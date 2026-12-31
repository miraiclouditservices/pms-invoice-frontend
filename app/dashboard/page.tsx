'use client';

import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRight,
  Building2,
  PieChart,
  Wallet,
  Receipt,
  Wrench,
  Users,
  CalendarCheck2,
  ClipboardCheck,
  Plus,
  FileText,
  UserPlus,
  Activity,
  ShieldCheck,
  AlertOctagon,
  Inbox,
  ChevronDown,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../lib/apiClient';
import type { DashboardThemeTokens } from '../../components/dashboard/DashboardCharts';

const ChartPlaceholder = () => (
  <div className="dash-skel" style={{ width: '100%', height: '210px', borderRadius: '10px' }} />
);

const DonutMetricCard = dynamic(
  () => import('../../components/dashboard/DashboardCharts').then((m) => m.DonutMetricCard),
  { ssr: false, loading: () => <article className="dash-card dash-chart-card"><ChartPlaceholder /></article> }
);

const VisitorTrafficChart = dynamic(
  () => import('../../components/dashboard/DashboardCharts').then((m) => m.VisitorTrafficChart),
  { ssr: false, loading: ChartPlaceholder }
);

const CollectionsBarChart = dynamic(
  () => import('../../components/dashboard/DashboardCharts').then((m) => m.CollectionsBarChart),
  { ssr: false, loading: ChartPlaceholder }
);

const getRootToken = (name: string, fallback: string) => {
  if (typeof window === 'undefined') return fallback;
  const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return val || fallback;
};

const mapBootstrapIcon = (iconName?: string): LucideIcon => {
  const key = (iconName || '').toLowerCase();
  if (key.includes('building') || key.includes('door') || key.includes('house')) return Building2;
  if (key.includes('pie') || key.includes('percent') || key.includes('chart')) return PieChart;
  if (key.includes('rupee') || key.includes('currency') || key.includes('wallet') || key.includes('cash')) return Wallet;
  if (key.includes('receipt') || key.includes('invoice') || key.includes('bill')) return Receipt;
  if (key.includes('tool') || key.includes('wrench') || key.includes('complaint') || key.includes('exclamation')) return Wrench;
  if (key.includes('person-plus') || key.includes('invite')) return UserPlus;
  if (key.includes('people') || key.includes('visitor') || key.includes('person') || key.includes('badge')) return Users;
  if (key.includes('calendar') || key.includes('book')) return CalendarCheck2;
  if (key.includes('clipboard') || key.includes('order') || key.includes('check')) return ClipboardCheck;
  if (key.includes('plus')) return Plus;
  if (key.includes('file')) return FileText;
  if (key.includes('shield')) return ShieldCheck;
  if (key.includes('graph') || key.includes('trend')) return TrendingUp;
  return Activity;
};

export default function DashboardPage() {
  const router = useRouter();
  const { user, activeProperty, properties, switchProperty } = useAuth();
  const [data, setData] = useState<any>(null);
  const [buildings, setBuildings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Dashboard Filters
  const [dateRange, setDateRange] = useState('month');
  const [selectedBuilding, setSelectedBuilding] = useState('');

  const primaryRole = user?.primaryRole?.toUpperCase() || (user?.isPlatformAdmin ? 'PLATFORM_OWNER' : 'VIEWER');
  const isPlatformOwner = user?.isPlatformAdmin || primaryRole === 'PLATFORM_OWNER';
  const activeAbortRef = useRef<AbortController | null>(null);
  const hasDataRef = useRef(false);

  const loadDashboard = useCallback(async (isManualRefresh = false) => {
    if (primaryRole === 'TAX_INVOICE_USER') {
      router.replace('/invoices/dashboard');
      return;
    }

    // Cancel any previous in-flight request when filters/routes change quickly
    if (activeAbortRef.current) {
      activeAbortRef.current.abort();
    }
    const controller = new AbortController();
    activeAbortRef.current = controller;

    if (isManualRefresh || hasDataRef.current) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError('');
    try {
      const endpoint = isPlatformOwner
        ? '/platform/dashboard'
        : `/properties/dashboard?role=${primaryRole}${selectedBuilding ? `&buildingId=${selectedBuilding}` : ''}&range=${dateRange}`;

      const reqConfig = {
        signal: controller.signal,
        ...(isManualRefresh ? { headers: { 'x-bypass-cache': '1' } } : {}),
      };

      const [dashRes, bldgRes] = await Promise.all([
        apiClient.get(endpoint, reqConfig),
        !isPlatformOwner
          ? apiClient.get('/structure/buildings', reqConfig)
          : Promise.resolve({ data: { success: true, data: [] } }),
      ]);

      if (controller.signal.aborted) return;

      if (dashRes.data.success) {
        hasDataRef.current = true;
        setData(dashRes.data.data);
      }
      if (bldgRes.data?.success) {
        setBuildings(bldgRes.data.data);
      }
    } catch (err: any) {
      if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError' || controller.signal.aborted) {
        return;
      }
      setError(err.message || 'Failed to load live dashboard data');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [primaryRole, isPlatformOwner, selectedBuilding, dateRange, router]);

  useEffect(() => {
    loadDashboard();
    return () => {
      activeAbortRef.current?.abort();
    };
  }, [user?._id, activeProperty?._id, loadDashboard]);

  const theme = useMemo<DashboardThemeTokens>(
    () => ({
      primary: getRootToken('--pms-primary', '#2563EB'),
      success: getRootToken('--pms-success', '#16A34A'),
      warning: getRootToken('--pms-warning', '#F59E0B'),
      danger: getRootToken('--pms-danger', '#DC2626'),
      secondary: getRootToken('--pms-secondary', '#64748B'),
      border: getRootToken('--pms-border', '#E2E8F0'),
      cardBg: getRootToken('--pms-card-bg', '#FFFFFF'),
      sidebarBg: getRootToken('--pms-sidebar-bg', '#0F172A'),
    }),
    []
  );

  const summaryCards = data?.summaryCards || [];
  const quickActions = data?.quickActions || [];
  const charts = data?.charts || {};
  const recent = data?.recentActivities || {};

  // Memoized chart series so lazy-loaded Chart.js panels never re-initialize needlessly
  const occupancyLabels = useMemo<string[]>(
    () =>
      isPlatformOwner
        ? charts.propertyTypes?.labels || ['Residential', 'Commercial', 'Coworking']
        : charts.occupancy?.labels || ['Occupied', 'Vacant', 'Reserved', 'Maintenance'],
    [isPlatformOwner, charts.propertyTypes?.labels, charts.occupancy?.labels]
  );
  const occupancyValues = useMemo<number[]>(
    () =>
      isPlatformOwner
        ? charts.propertyTypes?.data || [0, 0, 0]
        : charts.occupancy?.data || [0, 0, 0, 0],
    [isPlatformOwner, charts.propertyTypes?.data, charts.occupancy?.data]
  );
  const occupancyColors = useMemo(
    () =>
      isPlatformOwner
        ? [theme.primary, theme.success, theme.warning]
        : [theme.success, theme.secondary, theme.primary, theme.danger],
    [isPlatformOwner, theme]
  );

  const collectionsLabels = useMemo<string[]>(
    () =>
      isPlatformOwner
        ? charts.revenueComparison?.labels || ['Total Billed', 'Collected', 'Pending']
        : charts.collections?.labels || ['Billed', 'Collected', 'Outstanding'],
    [isPlatformOwner, charts.revenueComparison?.labels, charts.collections?.labels]
  );
  const collectionsValues = useMemo<number[]>(
    () =>
      isPlatformOwner
        ? charts.revenueComparison?.data || [0, 0, 0]
        : charts.collections?.data || [0, 0, 0],
    [isPlatformOwner, charts.revenueComparison?.data, charts.collections?.data]
  );

  const statusLabels = useMemo<string[]>(
    () =>
      isPlatformOwner
        ? charts.orgStatus?.labels || ['Active', 'Suspended', 'Pending']
        : charts.complaints?.labels || ['Open', 'In Progress', 'Resolved'],
    [isPlatformOwner, charts.orgStatus?.labels, charts.complaints?.labels]
  );
  const statusValues = useMemo<number[]>(
    () =>
      isPlatformOwner
        ? charts.orgStatus?.data || [0, 0, 0]
        : charts.complaints?.data || [0, 0, 0],
    [isPlatformOwner, charts.orgStatus?.data, charts.complaints?.data]
  );
  const statusColors = useMemo(
    () =>
      isPlatformOwner
        ? [theme.success, theme.danger, theme.warning]
        : [theme.danger, theme.warning, theme.success],
    [isPlatformOwner, theme]
  );

  if (loading) {
    return (
      <section className="dash-canvas">
        <div className="dash-inner">
          <div className="dash-loading">
            <div className="dash-skeleton-head">
              <div className="dash-skel dash-skel--title" />
              <div className="dash-skel dash-skel--sub" />
            </div>
            <div className="dash-kpi-grid">
              {[0, 1, 2, 3].map(i => (
                <div key={i} className="dash-skel dash-skel--kpi" />
              ))}
            </div>
            <div className="dash-hero-grid">
              <div className="dash-skel dash-skel--panel" />
              <div className="dash-skel dash-skel--panel" />
            </div>
          </div>
        </div>
        <style jsx global>{DASH_STYLES}</style>
      </section>
    );
  }

  if (error) {
    return (
      <section className="dash-canvas">
        <div className="dash-inner">
          <div className="dash-error-card" role="alert">
            <div className="dash-error-left">
              <span className="dash-error-icon" aria-hidden="true">
                <AlertOctagon size={18} strokeWidth={2} />
              </span>
              <div>
                <div className="dash-error-title">Unable to load dashboard</div>
                <div className="dash-error-msg">{error}</div>
              </div>
            </div>
            <button type="button" onClick={() => loadDashboard(true)} className="dash-refresh-btn">
              <RefreshCw size={14} strokeWidth={2} aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        </div>
        <style jsx global>{DASH_STYLES}</style>
      </section>
    );
  }

  const hasComplaints = Array.isArray(recent.complaints) && recent.complaints.length > 0;
  const hasVisitors = !hasComplaints && Array.isArray(recent.visitors) && recent.visitors.length > 0;

  return (
    <section className="dash-canvas">
      <div className="dash-inner">
        {/* 1. Fresh Compact Header & Controls */}
        <header className="dash-header">
          <div className="dash-heading">
            <div className="dash-title-row">
              <h1 className="dash-title">
                {isPlatformOwner ? 'Platform Governance Overview' : 'Operations Hub'}
              </h1>
              {isPlatformOwner && (
                <span className="dash-role-badge">{primaryRole.replace(/_/g, ' ')}</span>
              )}
            </div>
            {isPlatformOwner && (
              <p className="dash-subtitle">
                Multi-tenant SaaS metrics, active subscriptions, and enterprise revenue analytics
              </p>
            )}
          </div>

          <div className="dash-controls">
            {!isPlatformOwner && properties.length > 1 && (
              <div className="dash-select-wrap">
                <select
                  className="dash-select"
                  value={activeProperty?._id || ''}
                  onChange={e => switchProperty(e.target.value)}
                  aria-label="Switch property"
                >
                  {properties.map(p => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.propertyType})
                    </option>
                  ))}
                </select>
                <ChevronDown size={13} strokeWidth={2} className="dash-select-chevron" aria-hidden="true" />
              </div>
            )}

            {!isPlatformOwner && buildings.length > 0 && (
              <div className="dash-select-wrap">
                <select
                  className="dash-select"
                  value={selectedBuilding}
                  onChange={e => setSelectedBuilding(e.target.value)}
                  aria-label="Filter by building"
                >
                  <option value="">All Buildings</option>
                  {buildings.map(b => (
                    <option key={b._id} value={b._id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <ChevronDown size={13} strokeWidth={2} className="dash-select-chevron" aria-hidden="true" />
              </div>
            )}

            <div className="dash-segmented" role="group" aria-label="Date range">
              {[
                { id: 'today', label: 'Today' },
                { id: 'week', label: 'Week' },
                { id: 'month', label: 'Month' },
                { id: 'quarter', label: 'Quarter' },
              ].map(r => (
                <button
                  key={r.id}
                  type="button"
                  className={`dash-seg-btn ${dateRange === r.id ? 'is-active' : ''}`}
                  onClick={() => setDateRange(r.id)}
                  aria-pressed={dateRange === r.id}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => loadDashboard(true)}
              className="dash-icon-btn"
              title="Refresh Live Data"
              aria-label="Refresh live dashboard data"
              disabled={refreshing}
            >
              <RefreshCw
                size={15}
                strokeWidth={2}
                className={refreshing ? 'dash-spin' : undefined}
                aria-hidden="true"
              />
            </button>
          </div>
        </header>

        {/* 2. KPI Metrics Grid */}
        {summaryCards.length > 0 && (
          <section className="dash-kpi-grid" aria-label="Key metrics">
            {summaryCards.map((card: any, idx: number) => {
              const isUp = card.trend === 'up';
              const Icon = mapBootstrapIcon(card.icon);
              return (
                <Link key={idx} href={card.href || '#'} className="dash-kpi-card">
                  <div className="dash-kpi-top">
                    <span className="dash-kpi-label">{card.title}</span>
                    <span className="dash-kpi-icon" aria-hidden="true">
                      <Icon size={15} strokeWidth={1.85} />
                    </span>
                  </div>
                  <div className="dash-kpi-value">{card.value}</div>
                  <div className="dash-kpi-foot">
                    <span className={`dash-trend-pill ${isUp ? 'is-up' : 'is-down'}`}>
                      {isUp ? (
                        <ArrowUpRight size={12} strokeWidth={2.3} aria-hidden="true" />
                      ) : (
                        <ArrowDownRight size={12} strokeWidth={2.3} aria-hidden="true" />
                      )}
                      <span>{card.changePercent}%</span>
                    </span>
                    <span className="dash-kpi-period">vs last period</span>
                  </div>
                </Link>
              );
            })}
          </section>
        )}

        {/* 3. Compact Permitted Quick Actions Toolbar */}
        {quickActions.length > 0 && (
          <section className="dash-actions-bar" aria-label="Quick actions">
            <div className="dash-actions-meta">
              <span className="dash-actions-title">Quick Actions</span>
              <span className="dash-meta-pill">Role Scoped</span>
            </div>
            <div className="dash-actions-list">
              {quickActions.map((act: any, idx: number) => {
                const Icon = mapBootstrapIcon(act.icon);
                return (
                  <Link key={idx} href={act.href} className="dash-action-btn">
                    <Icon size={14} strokeWidth={1.9} className="dash-action-icon" aria-hidden="true" />
                    <span>{act.name}</span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* 4. Bento Row A: Traffic Trend (Hero) + Recent Operational Events */}
        <section className="dash-hero-grid" aria-label="Traffic and recent events">
          <article className="dash-card dash-traffic-card">
            <div className="dash-card-head">
              <div>
                <h2 className="dash-card-title">Hourly Visitor &amp; Security Traffic</h2>
                <p className="dash-card-sub">Gate activity throughout the day</p>
              </div>
              <span className="dash-live-pill">
                <span className="dash-live-dot" aria-hidden="true" />
                <span>Live Gate</span>
              </span>
            </div>
            <VisitorTrafficChart theme={theme} />
          </article>

          <article className="dash-card dash-events-card">
            <div className="dash-card-head">
              <div>
                <h2 className="dash-card-title">Recent Operational Events</h2>
                <p className="dash-card-sub">Latest complaints &amp; gate logs</p>
              </div>
              <Link href="/reports" className="dash-view-all">
                <span>View Full Logs</span>
                <ArrowRight size={13} strokeWidth={2} aria-hidden="true" />
              </Link>
            </div>

            {hasComplaints || hasVisitors ? (
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Item #</th>
                      <th>Type / Title</th>
                      <th>Status</th>
                      <th className="dash-right">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hasComplaints
                      ? recent.complaints.map((c: any) => (
                          <tr key={c._id}>
                            <td className="dash-cell-code">{c.complaintNumber}</td>
                            <td className="dash-cell-title" title={c.title || c.category}>
                              {c.title || c.category}
                            </td>
                            <td>
                              <span
                                className={`dash-status-pill ${
                                  c.status === 'RESOLVED' ? 'is-success' : 'is-warning'
                                }`}
                              >
                                {c.status}
                              </span>
                            </td>
                            <td className="dash-cell-time dash-right">
                              {c.createdAt
                                ? new Date(c.createdAt).toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : '—'}
                            </td>
                          </tr>
                        ))
                      : recent.visitors.map((v: any) => (
                          <tr key={v._id}>
                            <td className="dash-cell-code">{v.visitorPassNumber || 'PASS'}</td>
                            <td className="dash-cell-title" title={`${v.visitorName} (${v.purpose})`}>
                              {v.visitorName} ({v.purpose})
                            </td>
                            <td>
                              <span className="dash-status-pill is-primary">{v.status}</span>
                            </td>
                            <td className="dash-cell-time dash-right">Today</td>
                          </tr>
                        ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="dash-empty-events">
                <span className="dash-empty-icon" aria-hidden="true">
                  <Inbox size={18} strokeWidth={1.7} />
                </span>
                <div className="dash-empty-title">No recent events logged</div>
                <div className="dash-empty-sub">
                  New operational activity and gate passes will appear here automatically.
                </div>
              </div>
            )}
          </article>
        </section>

        {/* 5. Bento Row B: 3 Equal Breakdown Cards */}
        <section className="dash-breakdown-grid" aria-label="Portfolio analytics breakdown">
          <DonutMetricCard
            title={isPlatformOwner ? 'Property Distribution' : 'Space Occupancy'}
            subtitle={isPlatformOwner ? 'Across subscriber spaces' : 'Live unit allocation'}
            badge="Live DB"
            labels={occupancyLabels}
            values={occupancyValues}
            colors={occupancyColors}
            surfaceColor={theme.cardBg}
            centerLabel={isPlatformOwner ? 'Total' : 'Units'}
          />

          <article className="dash-card dash-chart-card">
            <div className="dash-card-head">
              <div>
                <h3 className="dash-card-title">
                  {isPlatformOwner ? 'Subscription Invoicing' : 'Collection Breakdown'}
                </h3>
                <p className="dash-card-sub">Billing vs collected summary</p>
              </div>
              <span className="dash-meta-pill">Invoices API</span>
            </div>
            <CollectionsBarChart
              labels={collectionsLabels}
              values={collectionsValues}
              theme={theme}
            />
          </article>

          <DonutMetricCard
            title={isPlatformOwner ? 'Organisation Status' : 'Ticket SLA Status'}
            subtitle={isPlatformOwner ? 'Active vs suspended' : 'Helpdesk ticket pipeline'}
            badge={isPlatformOwner ? 'Live DB' : 'Tickets API'}
            labels={statusLabels}
            values={statusValues}
            colors={statusColors}
            surfaceColor={theme.cardBg}
            centerLabel={isPlatformOwner ? 'Orgs' : 'Tickets'}
          />
        </section>
      </div>

      <style jsx global>{DASH_STYLES}</style>
    </section>
  );
}

const DASH_STYLES = `
  /* Layered main-content canvas ONLY — leaves Sidebar & Topbar untouched */
  .dash-canvas {
    margin: -1.5rem -2rem -3rem;
    padding: 1.35rem 1.75rem 2.25rem;
    min-height: calc(100vh - 60px);
    background-color: color-mix(in srgb, var(--pms-border) 28%, var(--pms-bg));
  }

  .dash-inner {
    width: 100%;
    max-width: 1480px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  /* Header & Controls */
  .dash-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
    padding-bottom: 14px;
    border-bottom: 1px solid var(--pms-border);
  }

  .dash-heading {
    min-width: 0;
    flex: 1 1 320px;
  }

  .dash-title-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
  }

  .dash-title {
    margin: 0;
    font-family: 'Poppins', sans-serif;
    font-size: clamp(1.375rem, 1.8vw, 1.5625rem);
    font-weight: 600;
    line-height: 1.2;
    letter-spacing: -0.025em;
    color: var(--pms-text-main);
  }

  .dash-role-badge {
    display: inline-flex;
    align-items: center;
    padding: 3px 9px;
    border-radius: 999px;
    background-color: color-mix(in srgb, var(--pms-primary) 10%, var(--pms-card-bg));
    border: 1px solid color-mix(in srgb, var(--pms-primary) 22%, var(--pms-border));
    color: var(--pms-primary);
    font-size: 0.6875rem;
    font-weight: 600;
    letter-spacing: 0.03em;
    white-space: nowrap;
  }

  .dash-subtitle {
    margin: 3px 0 0;
    font-size: 0.8125rem;
    line-height: 1.45;
    color: var(--pms-text-muted);
  }

  .dash-controls {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    flex-shrink: 0;
  }

  .dash-select-wrap {
    position: relative;
    display: inline-flex;
    align-items: center;
  }

  .dash-select {
    appearance: none;
    -webkit-appearance: none;
    height: 34px;
    padding: 0 28px 0 11px;
    border-radius: 8px;
    border: 1px solid var(--pms-border);
    background-color: var(--pms-card-bg);
    color: var(--pms-text-main);
    font-size: 0.78rem;
    font-weight: 500;
    cursor: pointer;
    outline: none;
    transition: border-color 0.14s ease, box-shadow 0.14s ease;
  }

  .dash-select:focus {
    border-color: var(--pms-primary);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--pms-primary) 12%, transparent);
  }

  .dash-select-chevron {
    position: absolute;
    right: 9px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--pms-text-muted);
    pointer-events: none;
  }

  .dash-segmented {
    display: inline-flex;
    align-items: center;
    padding: 3px;
    border-radius: 9px;
    background-color: color-mix(in srgb, var(--pms-border) 45%, var(--pms-bg));
    border: 1px solid var(--pms-border);
    gap: 2px;
  }

  .dash-seg-btn {
    height: 28px;
    padding: 0 11px;
    border: none;
    border-radius: 6px;
    background: transparent;
    color: var(--pms-secondary);
    font-size: 0.76rem;
    font-weight: 500;
    cursor: pointer;
    white-space: nowrap;
    transition: background-color 0.14s ease, color 0.14s ease, box-shadow 0.14s ease;
  }

  .dash-seg-btn:hover {
    color: var(--pms-text-main);
  }

  .dash-seg-btn.is-active {
    background-color: var(--pms-card-bg);
    color: var(--pms-text-main);
    font-weight: 600;
    box-shadow: 0 1px 3px color-mix(in srgb, var(--pms-text-main) 10%, transparent);
  }

  .dash-icon-btn {
    width: 34px;
    height: 34px;
    border-radius: 8px;
    border: 1px solid var(--pms-border);
    background-color: var(--pms-card-bg);
    color: var(--pms-secondary);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: border-color 0.14s ease, color 0.14s ease, background-color 0.14s ease;
  }

  .dash-icon-btn:hover:not(:disabled) {
    border-color: var(--pms-secondary);
    color: var(--pms-text-main);
    background-color: var(--pms-bg);
  }

  .dash-spin {
    animation: dashSpin 0.8s linear infinite;
  }

  /* KPI Grid */
  .dash-kpi-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
  }

  .dash-kpi-card {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 14px 16px;
    border-radius: 12px;
    border: 1px solid var(--pms-border);
    background-color: var(--pms-card-bg);
    text-decoration: none;
    box-shadow: 0 1px 2px color-mix(in srgb, var(--pms-text-main) 4%, transparent);
    transition: border-color 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
  }

  .dash-kpi-card:hover {
    border-color: color-mix(in srgb, var(--pms-primary) 38%, var(--pms-border));
    box-shadow: 0 8px 20px -10px color-mix(in srgb, var(--pms-text-main) 10%, transparent);
    transform: translateY(-1px);
  }

  .dash-kpi-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .dash-kpi-label {
    font-size: 0.78rem;
    font-weight: 500;
    color: var(--pms-text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .dash-kpi-icon {
    width: 28px;
    height: 28px;
    border-radius: 7px;
    border: 1px solid var(--pms-border);
    background-color: var(--pms-bg);
    color: var(--pms-secondary);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    transition: color 0.15s ease, background-color 0.15s ease, border-color 0.15s ease;
  }

  .dash-kpi-card:hover .dash-kpi-icon {
    color: var(--pms-primary);
    border-color: color-mix(in srgb, var(--pms-primary) 26%, var(--pms-border));
    background-color: color-mix(in srgb, var(--pms-primary) 8%, var(--pms-card-bg));
  }

  .dash-kpi-value {
    font-family: 'Poppins', sans-serif;
    font-size: clamp(1.45rem, 1.9vw, 1.65rem);
    font-weight: 600;
    line-height: 1.1;
    letter-spacing: -0.025em;
    color: var(--pms-text-main);
    font-variant-numeric: tabular-nums;
  }

  .dash-kpi-foot {
    display: flex;
    align-items: center;
    gap: 7px;
  }

  .dash-trend-pill {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 2px 6px;
    border-radius: 5px;
    font-size: 0.6875rem;
    font-weight: 600;
    line-height: 1.25;
  }

  .dash-trend-pill.is-up {
    background-color: color-mix(in srgb, var(--pms-success) 12%, var(--pms-card-bg));
    color: var(--pms-success);
  }

  .dash-trend-pill.is-down {
    background-color: color-mix(in srgb, var(--pms-danger) 11%, var(--pms-card-bg));
    color: var(--pms-danger);
  }

  .dash-kpi-period {
    font-size: 0.72rem;
    color: var(--pms-text-muted);
  }

  /* Compact Quick Actions Bar */
  .dash-actions-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    padding: 10px 14px;
    border-radius: 12px;
    border: 1px solid var(--pms-border);
    background-color: var(--pms-card-bg);
    box-shadow: 0 1px 2px color-mix(in srgb, var(--pms-text-main) 4%, transparent);
  }

  .dash-actions-meta {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  .dash-actions-title {
    font-size: 0.74rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--pms-text-muted);
  }

  .dash-actions-list {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 7px;
  }

  .dash-action-btn {
    height: 32px;
    padding: 0 12px;
    border-radius: 8px;
    border: 1px solid var(--pms-border);
    background-color: var(--pms-bg);
    color: var(--pms-text-main);
    font-size: 0.78rem;
    font-weight: 500;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
    transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  }

  .dash-action-icon {
    color: var(--pms-secondary);
    transition: color 0.14s ease;
  }

  .dash-action-btn:hover {
    background-color: var(--pms-card-bg);
    border-color: color-mix(in srgb, var(--pms-primary) 45%, var(--pms-border));
    color: var(--pms-primary);
  }

  .dash-action-btn:hover .dash-action-icon {
    color: var(--pms-primary);
  }

  /* Bento Card Base */
  .dash-card {
    background-color: var(--pms-card-bg);
    border: 1px solid var(--pms-border);
    border-radius: 12px;
    padding: 16px 18px;
    display: flex;
    flex-direction: column;
    box-shadow: 0 1px 2px color-mix(in srgb, var(--pms-text-main) 4%, transparent);
    min-width: 0;
  }

  .dash-card-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 14px;
  }

  .dash-card-title {
    margin: 0;
    font-family: 'Poppins', sans-serif;
    font-size: 0.92rem;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.01em;
    color: var(--pms-text-main);
  }

  .dash-card-sub {
    margin: 2px 0 0;
    font-size: 0.74rem;
    color: var(--pms-text-muted);
    line-height: 1.35;
  }

  .dash-meta-pill {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 999px;
    border: 1px solid var(--pms-border);
    background-color: var(--pms-bg);
    color: var(--pms-secondary);
    font-size: 0.66rem;
    font-weight: 600;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .dash-live-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 9px;
    border-radius: 999px;
    border: 1px solid color-mix(in srgb, var(--pms-success) 25%, var(--pms-border));
    background-color: color-mix(in srgb, var(--pms-success) 10%, var(--pms-card-bg));
    color: var(--pms-success);
    font-size: 0.68rem;
    font-weight: 600;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .dash-live-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background-color: var(--pms-success);
  }

  .dash-view-all {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--pms-primary);
    text-decoration: none;
    white-space: nowrap;
    flex-shrink: 0;
    transition: color 0.14s ease;
  }

  .dash-view-all:hover { color: var(--pms-primary-hover); }

  /* Row A: Hero Bento (Traffic + Events) */
  .dash-hero-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
    gap: 14px;
    align-items: stretch;
  }

  .dash-line-canvas {
    position: relative;
    height: 230px;
    width: 100%;
  }

  /* Events Table */
  .dash-table-wrap {
    overflow-x: auto;
    flex: 1 1 auto;
  }

  .dash-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.78rem;
  }

  .dash-table thead th {
    padding: 8px 10px;
    border-bottom: 1px solid var(--pms-border);
    background-color: var(--pms-bg);
    font-size: 0.66rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--pms-text-muted);
    text-align: left;
    white-space: nowrap;
  }

  .dash-table thead th.dash-right,
  .dash-table tbody td.dash-right {
    text-align: right;
  }

  .dash-table tbody td {
    padding: 10px 10px;
    border-bottom: 1px solid var(--pms-border);
    vertical-align: middle;
    color: var(--pms-text-main);
  }

  .dash-table tbody tr:last-child td { border-bottom: none; }
  .dash-table tbody tr:hover { background-color: color-mix(in srgb, var(--pms-bg) 70%, var(--pms-card-bg)); }

  .dash-cell-code {
    font-family: monospace;
    font-size: 0.72rem;
    font-weight: 600;
    color: var(--pms-primary);
    white-space: nowrap;
  }

  .dash-cell-title {
    max-width: 170px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 500;
  }

  .dash-cell-time {
    font-size: 0.72rem;
    color: var(--pms-text-muted);
    white-space: nowrap;
  }

  .dash-status-pill {
    display: inline-flex;
    align-items: center;
    padding: 2px 7px;
    border-radius: 999px;
    font-size: 0.64rem;
    font-weight: 600;
    white-space: nowrap;
  }

  .dash-status-pill.is-success { background-color: color-mix(in srgb, var(--pms-success) 13%, var(--pms-card-bg)); color: var(--pms-success); }
  .dash-status-pill.is-warning { background-color: color-mix(in srgb, var(--pms-warning) 16%, var(--pms-card-bg)); color: var(--pms-text-main); }
  .dash-status-pill.is-primary { background-color: color-mix(in srgb, var(--pms-primary) 12%, var(--pms-card-bg)); color: var(--pms-primary); }

  .dash-empty-events {
    flex: 1 1 auto;
    min-height: 180px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 20px 16px;
    border-radius: 10px;
    background-color: var(--pms-bg);
    border: 1px dashed var(--pms-border);
    gap: 6px;
  }

  .dash-empty-icon {
    width: 36px;
    height: 36px;
    border-radius: 9px;
    background-color: var(--pms-card-bg);
    border: 1px solid var(--pms-border);
    color: var(--pms-text-muted);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 2px;
  }

  .dash-empty-title {
    font-size: 0.84rem;
    font-weight: 600;
    color: var(--pms-text-main);
  }

  .dash-empty-sub {
    max-width: 240px;
    font-size: 0.74rem;
    color: var(--pms-text-muted);
    line-height: 1.4;
  }

  /* Row B: 3 Equal Breakdown Cards */
  .dash-breakdown-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 14px;
    align-items: stretch;
  }

  .dash-bar-canvas {
    position: relative;
    height: 210px;
    width: 100%;
    flex: 1 1 auto;
  }

  .dash-donut-wrap {
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 14px;
  }

  .dash-donut-canvas {
    position: relative;
    width: 148px;
    height: 148px;
  }

  .dash-donut-center {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    pointer-events: none;
  }

  .dash-donut-total {
    font-family: 'Poppins', sans-serif;
    font-size: 1.35rem;
    font-weight: 700;
    line-height: 1.1;
    color: var(--pms-text-main);
    font-variant-numeric: tabular-nums;
  }

  .dash-donut-caption {
    font-size: 0.68rem;
    font-weight: 500;
    color: var(--pms-text-muted);
    margin-top: 2px;
  }

  .dash-legend {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: auto;
    padding-top: 10px;
    border-top: 1px solid var(--pms-border);
  }

  .dash-legend-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 0.76rem;
  }

  .dash-legend-left {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
  }

  .dash-legend-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
  }

  .dash-legend-label {
    color: var(--pms-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .dash-legend-val {
    font-weight: 600;
    color: var(--pms-text-main);
    font-variant-numeric: tabular-nums;
  }

  /* Loading Skeleton */
  .dash-loading { display: flex; flex-direction: column; gap: 16px; }
  .dash-skeleton-head { display: flex; flex-direction: column; gap: 8px; }
  .dash-skel {
    border-radius: 10px;
    background: linear-gradient(
      90deg,
      var(--pms-border) 25%,
      var(--pms-bg) 50%,
      var(--pms-border) 75%
    );
    background-size: 200% 100%;
    animation: dashPulse 1.4s ease-in-out infinite;
  }
  .dash-skel--title { width: 260px; height: 24px; }
  .dash-skel--sub { width: 340px; max-width: 100%; height: 14px; }
  .dash-skel--kpi { height: 112px; }
  .dash-skel--panel { height: 280px; }

  /* Error Card */
  .dash-error-card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    padding: 16px 18px;
    border-radius: 12px;
    border: 1px solid color-mix(in srgb, var(--pms-danger) 28%, var(--pms-border));
    background-color: color-mix(in srgb, var(--pms-danger) 7%, var(--pms-card-bg));
  }

  .dash-error-left { display: flex; align-items: center; gap: 12px; }
  .dash-error-icon {
    width: 34px;
    height: 34px;
    border-radius: 8px;
    background-color: color-mix(in srgb, var(--pms-danger) 14%, var(--pms-card-bg));
    color: var(--pms-danger);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .dash-error-title { font-size: 0.88rem; font-weight: 600; color: var(--pms-text-main); }
  .dash-error-msg { font-size: 0.78rem; color: var(--pms-secondary); }
  .dash-refresh-btn {
    height: 34px;
    padding: 0 13px;
    border-radius: 8px;
    border: 1px solid var(--pms-danger);
    background-color: var(--pms-card-bg);
    color: var(--pms-danger);
    font-size: 0.78rem;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
  }

  @keyframes dashSpin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  @keyframes dashPulse {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }

  /* Responsive */
  @media (min-width: 1400px) {
    .dash-canvas {
      margin: -1.75rem calc(-1 * clamp(1.75rem, 2.5vw, 3.5rem)) -3.5rem;
      padding: 1.5rem clamp(1.75rem, 2.5vw, 3rem) 2.5rem;
      min-height: calc(100vh - 60px);
    }
  }

  @media (min-width: 1920px) {
    .dash-canvas {
      margin: -2.25rem calc(-1 * clamp(2.25rem, 3vw, 4.5rem)) -4.5rem;
      padding: 1.75rem clamp(2rem, 3vw, 3.5rem) 3rem;
      min-height: calc(100vh - 62px);
    }
    .dash-inner {
      max-width: 100%;
    }
  }

  @media (min-width: 2560px) {
    .dash-canvas {
      margin: -2.75rem calc(-1 * clamp(2.75rem, 3.5vw, 5.5rem)) -6rem;
      padding: 2rem clamp(2.5rem, 3.5vw, 4.5rem) 3.5rem;
      min-height: calc(100vh - 66px);
    }
  }

  @media (max-width: 1199.98px) {
    .dash-hero-grid { grid-template-columns: 1fr; }
    .dash-breakdown-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }

  @media (max-width: 991.98px) {
    .dash-canvas {
      margin: -1.125rem -1rem -2.5rem;
      padding: 1rem 1rem 2rem;
    }
    .dash-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }

  @media (max-width: 767.98px) {
    .dash-controls { width: 100%; }
    .dash-segmented { flex: 1 1 auto; }
    .dash-seg-btn { flex: 1 1 0; padding: 0 6px; }
    .dash-breakdown-grid { grid-template-columns: 1fr; }
  }

  @media (max-width: 480px) {
    .dash-kpi-grid { grid-template-columns: 1fr; }
  }
`;
