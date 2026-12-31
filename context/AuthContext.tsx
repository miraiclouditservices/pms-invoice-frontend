'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient, clearApiCache } from '../lib/apiClient';

export interface ModulePermissionEntry {
  module: string;
  actions: string[];
}

interface User {
  _id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  mobile?: string;
  primaryRole: string;
  isPlatformAdmin: boolean;
  organisationId?: string;
  propertyId?: string;
  assignedPropertyIds?: string[];
  isPropertyLocked?: boolean;
  modulePermissions?: ModulePermissionEntry[] | null;
}

interface Organisation {
  _id: string;
  name: string;
  code: string;
  type: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  logo?: string;
}

interface Property {
  _id: string;
  name: string;
  code: string;
  propertyType: string;
}

interface AuthContextType {
  user: User | null;
  organisation: Organisation | null;
  activeOrganisation?: Organisation | null;
  properties: Property[];
  activeProperty: Property | null;
  activePropertyType: 'RESIDENTIAL' | 'COMMERCIAL' | 'COWORKING' | 'ALL';
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  switchProperty: (propertyId: string) => void;
  hasPermission: (module: string, action: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const readStoredJson = <T,>(key: string): T | null => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [organisation, setOrganisation] = useState<Organisation | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [activeProperty, setActiveProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    clearApiCache();
    localStorage.removeItem('pms_access_token');
    localStorage.removeItem('pms_refresh_token');
    localStorage.removeItem('pms_user');
    localStorage.removeItem('pms_organisation');
    localStorage.removeItem('pms_properties');
    localStorage.removeItem('pms_active_org_id');
    localStorage.removeItem('pms_active_property_id');
    setUser(null);
    setOrganisation(null);
    setProperties([]);
    setActiveProperty(null);
  }, []);

  const fetchProfile = useCallback(async (hadCachedSession: boolean) => {
    try {
      const token = localStorage.getItem('pms_access_token');
      if (!token) {
        setLoading(false);
        return;
      }
      const res = await apiClient.get('/auth/me');
      if (res.data.success) {
        const u: User = res.data.data.user;
        const org: Organisation | null = res.data.data.organisation || null;
        const props: Property[] = res.data.data.properties || [];

        setUser(u);
        setOrganisation(org);
        setProperties(props);

        if (u) {
          localStorage.setItem('pms_user', JSON.stringify(u));
        }
        if (org) {
          localStorage.setItem('pms_organisation', JSON.stringify(org));
          localStorage.setItem('pms_active_org_id', org._id);
        }
        localStorage.setItem('pms_properties', JSON.stringify(props));

        const savedPropId = localStorage.getItem('pms_active_property_id');
        // Lock single-property users strictly to their assigned property (ignore tampered localStorage)
        const matchedProp = u?.isPropertyLocked || props.length === 1
          ? props[0] || null
          : props.find((p) => p._id === savedPropId) || props[0] || null;
        setActiveProperty(matchedProp);

        if (matchedProp?._id) {
          localStorage.setItem('pms_active_property_id', matchedProp._id);
        } else {
          localStorage.removeItem('pms_active_property_id');
        }
      }
    } catch (err: any) {
      if (err?.response?.status === 401) {
        logout();
      } else if (!hadCachedSession) {
        console.error('Failed to load profile', err);
        logout();
      }
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    const token = localStorage.getItem('pms_access_token');
    if (!token) {
      setLoading(false);
      return;
    }

    // Hydrate cached session immediately to avoid blocking full-screen loader
    const cachedUser = readStoredJson<User>('pms_user');
    const cachedOrg = readStoredJson<Organisation>('pms_organisation');
    const cachedProps = readStoredJson<Property[]>('pms_properties') || [];
    const savedPropId = localStorage.getItem('pms_active_property_id');

    let hadCachedSession = false;
    if (cachedUser) {
      hadCachedSession = true;
      setUser(cachedUser);
      setOrganisation(cachedOrg);
      setProperties(cachedProps);
      const matched = cachedUser?.isPropertyLocked || cachedProps.length === 1
        ? cachedProps[0] || null
        : cachedProps.find((p) => p._id === savedPropId) || cachedProps[0] || null;
      setActiveProperty(matched);
      if (matched?._id) {
        localStorage.setItem('pms_active_property_id', matched._id);
      }
      setLoading(false);
    }

    fetchProfile(hadCachedSession);
  }, [fetchProfile]);

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    try {
      const res = await apiClient.post('/auth/login', { email, password });
      if (res.data.success) {
        clearApiCache();
        const { user: u, tokens, organisation: org, properties: props } = res.data.data;
        const propList: Property[] = props || [];
        localStorage.setItem('pms_access_token', tokens.accessToken);
        localStorage.setItem('pms_refresh_token', tokens.refreshToken);
        localStorage.setItem('pms_user', JSON.stringify(u));
        localStorage.setItem('pms_properties', JSON.stringify(propList));
        if (org) {
          localStorage.setItem('pms_organisation', JSON.stringify(org));
          localStorage.setItem('pms_active_org_id', org._id);
        }

        setUser(u);
        setOrganisation(org || null);
        setProperties(propList);

        if (propList.length > 0) {
          setActiveProperty(propList[0]);
          localStorage.setItem('pms_active_property_id', propList[0]._id);
        } else {
          setActiveProperty(null);
          localStorage.removeItem('pms_active_property_id');
        }

        return true;
      }
      return false;
    } catch (err: any) {
      if (err.response?.status === 503) {
        throw new Error('Backend service is suspended (HTTP 503 on Render). Please check your Render dashboard or run the local backend.');
      } else if (err.response?.status === 502) {
        throw new Error('Backend service is waking up or temporarily unavailable (HTTP 502). Please retry in a moment.');
      } else if (err.code === 'ERR_NETWORK') {
        throw new Error('Network error: Unable to connect to the backend server.');
      }
      throw new Error(err.response?.data?.message || err.message || 'Invalid username or password.');
    }
  }, []);

  const switchProperty = useCallback((propertyId: string) => {
    if (user?.isPropertyLocked || properties.length <= 1) {
      return;
    }
    const prop = properties.find((p) => p._id === propertyId);
    if (prop && prop._id !== activeProperty?._id) {
      clearApiCache();
      localStorage.setItem('pms_active_property_id', prop._id);
      setActiveProperty(prop);
      router.refresh();
    }
  }, [user?.isPropertyLocked, properties, activeProperty?._id, router]);

  const hasPermission = useCallback((moduleName: string, actionName: string): boolean => {
    if (!user) return false;
    if (user.isPlatformAdmin || user.primaryRole === 'PLATFORM_OWNER' || user.primaryRole === 'ORGANISATION_OWNER') {
      return true;
    }
    const modKey = String(moduleName || '').toLowerCase();
    const actKey = String(actionName || '').toLowerCase();
    if (Array.isArray(user.modulePermissions)) {
      const entry = user.modulePermissions.find((p) => p.module.toLowerCase() === modKey);
      if (!entry) return false;
      return entry.actions.some((a) => {
        const lower = a.toLowerCase();
        return lower === 'manage' || lower === actKey;
      });
    }
    if (user.primaryRole === 'PROPERTY_MANAGER' && !['PLATFORM_OWNER', 'ORGANISATION'].includes(moduleName)) {
      return true;
    }
    return true;
  }, [user]);

  const activePropertyType: 'RESIDENTIAL' | 'COMMERCIAL' | 'COWORKING' | 'ALL' =
    (activeProperty?.propertyType?.toUpperCase() as any) ||
    (organisation?.type?.toUpperCase() as any) ||
    'ALL';

  const contextValue = useMemo<AuthContextType>(() => ({
    user,
    organisation,
    activeOrganisation: organisation,
    properties,
    activeProperty,
    activePropertyType,
    loading,
    login,
    logout,
    switchProperty,
    hasPermission,
  }), [user, organisation, properties, activeProperty, activePropertyType, loading, login, logout, switchProperty, hasPermission]);

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
