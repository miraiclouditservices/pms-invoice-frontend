import axios, { type AxiosRequestConfig, type AxiosResponse } from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://pms-invoice-backend-2e6w.onrender.com/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// =========================================================================
// Lightweight In-Memory GET Cache & In-Flight Request Deduplication
// Zero extra dependencies • Tenant/user scoped • Auto-invalidated on writes
// =========================================================================
interface CacheEntry {
  response: AxiosResponse;
  expiresAt: number;
}

const MAX_CACHE_ENTRIES = 120;
const getCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<AxiosResponse>>();

const getScopePrefix = (): string => {
  if (typeof window === 'undefined') return 'ssr';
  const token = localStorage.getItem('pms_access_token') || '';
  // Use trailing signature fragment so different sessions never share cache
  const tokenTag = token.length > 16 ? token.slice(-16) : token;
  const orgId = localStorage.getItem('pms_active_org_id') || '';
  const propId = localStorage.getItem('pms_active_property_id') || '';
  return `${tokenTag}|${orgId}|${propId}`;
};

const serializeParams = (params: any): string => {
  if (!params) return '';
  if (params instanceof URLSearchParams) return params.toString();
  const keys = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort();
  return keys.map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(params[k]))}`).join('&');
};

const buildCacheKey = (url: string, config?: AxiosRequestConfig): string => {
  const scope = getScopePrefix();
  const paramStr = serializeParams(config?.params);
  return `${scope}::GET::${url}${paramStr ? `?${paramStr}` : ''}`;
};

const shouldBypassCache = (url: string, config?: AxiosRequestConfig): boolean => {
  if (typeof window === 'undefined') return true;
  if (config?.responseType && config.responseType !== 'json') return true;
  const headers = config?.headers as Record<string, any> | undefined;
  if (headers && (headers['x-bypass-cache'] || headers['X-Bypass-Cache'])) return true;
  const lower = url.toLowerCase();
  if (
    lower.includes('/auth/') ||
    lower.includes('/public/') ||
    lower.includes('/export') ||
    lower.includes('/pdf') ||
    lower.includes('/stream')
  ) {
    return true;
  }
  return false;
};

const getTtlMs = (url: string): number => {
  const lower = url.toLowerCase();
  if (
    lower.includes('/dashboard') ||
    lower.includes('/stats') ||
    lower.includes('/reports') ||
    lower.includes('/unread-count')
  ) {
    return 15_000; // 15s for dynamic dashboard metrics
  }
  return 30_000; // 30s for list/detail/metadata views
};

const setCacheEntry = (key: string, response: AxiosResponse, ttlMs: number) => {
  if (getCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = getCache.keys().next().value;
    if (oldestKey) getCache.delete(oldestKey);
  }
  getCache.set(key, { response, expiresAt: Date.now() + ttlMs });
};

export const clearApiCache = () => {
  getCache.clear();
  inFlightRequests.clear();
};

export const invalidateApiCache = (urlHint?: string) => {
  if (!urlHint) {
    clearApiCache();
    return;
  }
  const cleanPath = urlHint.split('?')[0].replace(/^\/+/, '');
  const segments = cleanPath.split('/').filter(Boolean);
  const resourcePrefix = segments.length > 0 ? `/${segments[0]}` : '/';

  for (const key of Array.from(getCache.keys())) {
    const urlPart = key.split('::GET::')[1] || '';
    if (
      urlPart.startsWith(resourcePrefix) ||
      urlPart.includes('/dashboard') ||
      urlPart.includes('/stats') ||
      urlPart.includes('/reports') ||
      urlPart.includes('/unread-count')
    ) {
      getCache.delete(key);
    }
  }
};

// Keep native Axios get method and wrap with cache + in-flight deduplication
const rawGet = apiClient.get.bind(apiClient);

apiClient.get = (function cachedGet(url: string, config?: AxiosRequestConfig) {
  if (shouldBypassCache(url, config)) {
    const cleanConfig = config ? { ...config } : undefined;
    if (cleanConfig?.headers) {
      const nextHeaders = { ...(cleanConfig.headers as Record<string, any>) };
      delete nextHeaders['x-bypass-cache'];
      delete nextHeaders['X-Bypass-Cache'];
      cleanConfig.headers = nextHeaders;
    }
    return rawGet(url, cleanConfig);
  }

  const key = buildCacheKey(url, config);
  const cached = getCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return Promise.resolve({ ...cached.response });
  }
  if (cached) {
    getCache.delete(key);
  }

  // Only share in-flight promises when caller does not attach a personal AbortSignal
  const canDedupe = !config?.signal;
  if (canDedupe) {
    const existing = inFlightRequests.get(key);
    if (existing) {
      return existing.then((res) => ({ ...res }));
    }
  }

  const promise = rawGet(url, config)
    .then((response) => {
      if (response.status >= 200 && response.status < 300) {
        setCacheEntry(key, response, getTtlMs(url));
      }
      return response;
    })
    .finally(() => {
      if (canDedupe) {
        inFlightRequests.delete(key);
      }
    });

  if (canDedupe) {
    inFlightRequests.set(key, promise);
  }

  return promise;
}) as typeof apiClient.get;

// Request interceptor to inject JWT token and active tenant/property context
apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('pms_access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    const activeOrgId = localStorage.getItem('pms_active_org_id');
    if (activeOrgId) {
      config.headers['x-organisation-id'] = activeOrgId;
    }

    const activePropId = localStorage.getItem('pms_active_property_id');
    if (activePropId) {
      config.headers['x-property-id'] = activePropId;
    }
  }

  return config;
}, (error) => {
  return Promise.reject(error);
});

// Response interceptor: auto-invalidate cache on writes + handle 401 expiry
apiClient.interceptors.response.use(
  (response) => {
    const method = (response.config?.method || 'get').toLowerCase();
    if (method === 'post' || method === 'put' || method === 'patch' || method === 'delete') {
      const reqUrl = response.config?.url || '';
      if (reqUrl.toLowerCase().includes('/auth/')) {
        clearApiCache();
      } else {
        invalidateApiCache(reqUrl);
      }
    }
    return response;
  },
  async (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      const currentPath = window.location.pathname;
      const isPublic = currentPath === '/' || currentPath === '/login' || currentPath.startsWith('/invoices/pay');
      if (!isPublic) {
        clearApiCache();
        localStorage.removeItem('pms_access_token');
        localStorage.removeItem('pms_user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);
