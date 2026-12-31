'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Plus,
  MapPin,
  ChevronRight,
  LayoutDashboard,
  Building2,
  Layers,
  DoorOpen,
  PieChart,
  UserCheck,
  Car,
  Receipt,
  Wrench,
  Cpu,
  CalendarCheck2,
  Bell,
  MessageSquare,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  AlertCircle,
  CheckCircle2,
  Clock,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import { apiClient } from '../../../lib/apiClient';

type DetailTab = 'overview' | 'buildings' | 'floors' | 'units' | 'analytics';

const OPERATIONS_MODULES: Array<{ key: string; label: string; icon: LucideIcon }> = [
  { key: 'visitor', label: 'Visitor Management', icon: UserCheck },
  { key: 'parking', label: 'Parking Bays', icon: Car },
  { key: 'billing', label: 'Billing & Invoices', icon: Receipt },
  { key: 'complaints', label: 'Complaints SLA', icon: Wrench },
  { key: 'amc', label: 'AMC & Assets', icon: Cpu },
  { key: 'bookings', label: 'Amenity Bookings', icon: CalendarCheck2 },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'chat', label: 'Community Chat', icon: MessageSquare },
  { key: 'accessControl', label: 'Access Control', icon: ShieldCheck },
];

export default function PropertyDetailPage() {
  const params = useParams();
  const propertyId = params?.id as string;

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');

  const loadData = async () => {
    setLoading(true);
    try {
      const [hierarchyRes, propRes] = await Promise.all([
        apiClient.get(`/properties/${propertyId}/hierarchy`),
        apiClient.get(`/properties/${propertyId}`),
      ]);

      const hierarchy = hierarchyRes.data.success ? hierarchyRes.data.data : {};
      const propDetail = propRes.data.success ? propRes.data.data.property : null;

      setData({
        property: propDetail || hierarchy.property,
        buildings: hierarchy.buildings || [],
        floors: hierarchy.floors || [],
        units: hierarchy.units || [],
      });
    } catch (err) {
      console.error('Failed to load property hierarchy', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (propertyId) loadData();
  }, [propertyId]);

  const property = data?.property;
  const buildings: any[] = data?.buildings || [];
  const floors: any[] = data?.floors || [];
  const units: any[] = data?.units || [];

  // Computed Occupancy metrics
  const totalUnits = units.length;
  const occupiedUnits = units.filter((u: any) => u.occupancyStatus === 'OCCUPIED').length;
  const vacantUnits = units.filter((u: any) => u.occupancyStatus === 'VACANT').length;
  const reservedUnits = units.filter((u: any) => u.occupancyStatus === 'RESERVED').length;
  const maintenanceUnits = units.filter((u: any) => u.occupancyStatus === 'MAINTENANCE').length;
  const occupancyRate = totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0;

  // Building label based on Property Type
  const buildingLabel = useMemo(() => {
    if (property?.propertyType === 'RESIDENTIAL') return { single: 'Tower / Block', plural: 'Towers & Blocks' };
    if (property?.propertyType === 'COMMERCIAL') return { single: 'Building / Wing', plural: 'Buildings & Wings' };
    if (property?.propertyType === 'COWORKING') return { single: 'Centre / Zone', plural: 'Workspace Centres' };
    return { single: 'Building', plural: 'Buildings' };
  }, [property?.propertyType]);

  // Unit label based on Property Type
  const unitLabel = useMemo(() => {
    if (property?.propertyType === 'RESIDENTIAL') return { single: 'Apartment / Flat', plural: 'Flats & Apartments' };
    if (property?.propertyType === 'COMMERCIAL') return { single: 'Office / Unit', plural: 'Commercial Offices' };
    if (property?.propertyType === 'COWORKING') return { single: 'Desk / Space', plural: 'Desks, Cabins & Rooms' };
    return { single: 'Unit / Space', plural: 'Units & Spaces' };
  }, [property?.propertyType]);

  if (loading) {
    return (
      <div className="pd-state-box">
        <div className="spinner-border text-primary" role="status"></div>
        <p className="pd-state-text">Loading property hierarchy...</p>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="pd-state-box pd-state-box--card">
        <div className="pd-state-icon" aria-hidden="true">
          <AlertCircle size={28} strokeWidth={1.7} />
        </div>
        <h2 className="pd-state-title">Property Not Found</h2>
        <p className="pd-state-text">This property might have been archived or removed.</p>
        <Link href="/properties" className="pd-btn pd-btn--primary">
          <ArrowLeft size={14} strokeWidth={2.1} aria-hidden="true" />
          <span>Back to Properties</span>
        </Link>
      </div>
    );
  }

  const locationString = [property.address, property.city, property.state, property.pincode]
    .filter(Boolean)
    .join(', ');

  const kpiItems: Array<{
    label: string;
    value: string | number;
    icon: LucideIcon;
    tone: 'primary' | 'default' | 'success' | 'warning';
  }> = [
    { label: buildingLabel.plural, value: buildings.length, icon: Building2, tone: 'primary' },
    { label: 'Floors / Zones', value: floors.length, icon: Layers, tone: 'default' },
    { label: `Total ${unitLabel.plural}`, value: totalUnits, icon: DoorOpen, tone: 'default' },
    { label: 'Occupied', value: occupiedUnits, icon: CheckCircle2, tone: 'success' },
    { label: 'Vacant', value: vacantUnits, icon: Clock, tone: 'warning' },
    { label: 'Occupancy Rate', value: `${occupancyRate}%`, icon: TrendingUp, tone: 'primary' },
  ];

  const tabs: Array<{ key: DetailTab; label: string; icon: LucideIcon }> = [
    { key: 'overview', label: 'Overview & Details', icon: LayoutDashboard },
    { key: 'buildings', label: `${buildingLabel.plural} (${buildings.length})`, icon: Building2 },
    { key: 'floors', label: `Floors (${floors.length})`, icon: Layers },
    { key: 'units', label: `${unitLabel.plural} (${totalUnits})`, icon: DoorOpen },
    { key: 'analytics', label: 'Analytics & Occupancy', icon: PieChart },
  ];

  return (
    <section className="pd-page" aria-label={property.name}>
      {/* Compact Breadcrumb */}
      <nav aria-label="Breadcrumb" className="pd-breadcrumb">
        <Link href="/dashboard" className="pd-crumb-link">
          Dashboard
        </Link>
        <ChevronRight size={13} strokeWidth={2} className="pd-crumb-sep" aria-hidden="true" />
        <Link href="/properties" className="pd-crumb-link">
          Properties
        </Link>
        <ChevronRight size={13} strokeWidth={2} className="pd-crumb-sep" aria-hidden="true" />
        <span className="pd-crumb-current" aria-current="page">
          {property.name}
        </span>
      </nav>

      {/* Unified Hero Header + KPI Strip + Tabs */}
      <div className="pd-hero-card">
        {/* Main Header */}
        <header className="pd-hero-header">
          <div className="pd-hero-info">
            <div className="pd-hero-title-row">
              <h1 className="pd-hero-title">{property.name}</h1>
              <span
                className={`pd-type-badge ${
                  property.propertyType === 'RESIDENTIAL'
                    ? 'is-residential'
                    : property.propertyType === 'COMMERCIAL'
                      ? 'is-commercial'
                      : 'is-coworking'
                }`}
              >
                {property.propertyType}
              </span>
              <span
                className={`pd-status-badge ${
                  property.status === 'ACTIVE'
                    ? 'is-active'
                    : property.status === 'UNDER_MAINTENANCE'
                      ? 'is-warning'
                      : 'is-inactive'
                }`}
              >
                {property.status?.replace(/_/g, ' ')}
              </span>
            </div>

            <div className="pd-hero-meta">
              <span className="pd-code-pill">Code: {property.code}</span>
              {locationString && (
                <span className="pd-location-line">
                  <MapPin size={13} strokeWidth={2} className="pd-location-icon" aria-hidden="true" />
                  <span>{locationString}</span>
                </span>
              )}
            </div>
          </div>

          <div className="pd-hero-actions">
            <Link href="/properties" className="pd-btn pd-btn--secondary">
              <ArrowLeft size={14} strokeWidth={2} aria-hidden="true" />
              <span>Back</span>
            </Link>
            <Link href={`/buildings?propertyId=${property._id}`} className="pd-btn pd-btn--primary">
              <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>Add {buildingLabel.single}</span>
            </Link>
          </div>
        </header>

        {/* Balanced KPI Cards Grid */}
        <div className="pd-kpi-grid">
          {kpiItems.map(item => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="pd-kpi-card">
                <div className="pd-kpi-top">
                  <span className="pd-kpi-label">{item.label}</span>
                  <span className={`pd-kpi-icon pd-kpi-icon--${item.tone}`} aria-hidden="true">
                    <Icon size={14} strokeWidth={1.9} />
                  </span>
                </div>
                <div className={`pd-kpi-value pd-kpi-value--${item.tone}`}>{item.value}</div>
              </div>
            );
          })}
        </div>

        {/* Property Navigation Tabs */}
        <nav className="pd-tabs" aria-label="Property sections">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`pd-tab ${active ? 'is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={14} strokeWidth={active ? 2.1 : 1.85} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* TAB 1: OVERVIEW & DETAILS */}
      {activeTab === 'overview' && (
        <div className="pd-overview-grid">
          {/* Property Specifications */}
          <article className="pd-panel">
            <h2 className="pd-panel-title">
              <span className="pd-panel-icon" aria-hidden="true">
                <Building2 size={15} strokeWidth={2} />
              </span>
              <span>Property Specifications</span>
            </h2>

            <div className="pd-spec-grid">
              <div className="pd-spec-item">
                <span className="pd-spec-label">Total Built-Up Area</span>
                <span className="pd-spec-value">
                  {property.totalBuiltUpArea ? `${Number(property.totalBuiltUpArea).toLocaleString()} sq.ft` : '—'}
                </span>
              </div>
              <div className="pd-spec-item">
                <span className="pd-spec-label">Common Amenity Area</span>
                <span className="pd-spec-value">
                  {property.commonArea ? `${Number(property.commonArea).toLocaleString()} sq.ft` : '—'}
                </span>
              </div>
              <div className="pd-spec-item">
                <span className="pd-spec-label">Land Area</span>
                <span className="pd-spec-value">
                  {property.totalLandArea ? `${Number(property.totalLandArea).toLocaleString()} sq.ft` : '—'}
                </span>
              </div>
              <div className="pd-spec-item">
                <span className="pd-spec-label">Operating Hours</span>
                <span className="pd-spec-value">{property.operatingHours || '24/7'}</span>
              </div>
            </div>

            <div className="pd-spec-divider" />

            <div className="pd-spec-item">
              <span className="pd-spec-label">Description</span>
              <p className="pd-spec-desc">{property.description || 'No description provided.'}</p>
            </div>
          </article>

          {/* Management & Helplines */}
          <article className="pd-panel">
            <h2 className="pd-panel-title">
              <span className="pd-panel-icon" aria-hidden="true">
                <Users size={15} strokeWidth={2} />
              </span>
              <span>Management &amp; Helplines</span>
            </h2>

            <div className="pd-spec-grid">
              <div className="pd-spec-item">
                <span className="pd-spec-label">Property Manager</span>
                <span className="pd-spec-value pd-spec-value--primary">{property.managerName || '—'}</span>
                {property.managerContact && <span className="pd-spec-sub">{property.managerContact}</span>}
              </div>
              <div className="pd-spec-item">
                <span className="pd-spec-label">Emergency / Security Helpline</span>
                <span className="pd-spec-value pd-spec-value--danger">{property.emergencyContact || '—'}</span>
              </div>
              <div className="pd-spec-item">
                <span className="pd-spec-label">Finance / Accounts Manager</span>
                <span className="pd-spec-value">{property.financeManager || '—'}</span>
              </div>
              <div className="pd-spec-item">
                <span className="pd-spec-label">Maintenance Manager</span>
                <span className="pd-spec-value">{property.maintenanceManager || '—'}</span>
              </div>
            </div>

            <div className="pd-spec-divider" />

            <div className="pd-spec-grid">
              <div className="pd-spec-item">
                <span className="pd-spec-label">Property Email</span>
                <span className="pd-spec-value pd-spec-value--break">{property.propertyEmail || '—'}</span>
              </div>
              <div className="pd-spec-item">
                <span className="pd-spec-label">Office Hours</span>
                <span className="pd-spec-value">{property.officeWorkingHours || '—'}</span>
              </div>
            </div>
          </article>

          {/* Enabled Operations Modules (Balanced 3x3 Grid) */}
          <article className="pd-panel pd-panel--full">
            <h2 className="pd-panel-title">
              <span className="pd-panel-icon" aria-hidden="true">
                <SlidersHorizontal size={15} strokeWidth={2} />
              </span>
              <span>Enabled Operations Modules</span>
            </h2>

            <div className="pd-modules-grid">
              {OPERATIONS_MODULES.map(mod => {
                const Icon = mod.icon;
                const isEnabled = property.modules?.[mod.key] !== false;
                return (
                  <div key={mod.key} className={`pd-module-card ${isEnabled ? 'is-active' : 'is-off'}`}>
                    <span className="pd-module-main">
                      <span className="pd-module-icon" aria-hidden="true">
                        <Icon size={15} strokeWidth={1.9} />
                      </span>
                      <span className="pd-module-label">{mod.label}</span>
                    </span>
                    <span className={`pd-module-status ${isEnabled ? 'is-active' : 'is-off'}`}>
                      {isEnabled ? 'Active' : 'Off'}
                    </span>
                  </div>
                );
              })}
            </div>
          </article>
        </div>
      )}

      {/* TAB 2: BUILDINGS */}
      {activeTab === 'buildings' && (
        <div className="pd-section">
          <div className="pd-section-header">
            <h2 className="pd-section-title">
              {buildingLabel.plural} ({buildings.length})
            </h2>
            <Link href={`/buildings?propertyId=${property._id}`} className="pd-btn pd-btn--primary">
              <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>Add {buildingLabel.single}</span>
            </Link>
          </div>

          {buildings.length === 0 ? (
            <div className="pd-state-box pd-state-box--card">
              <div className="pd-state-icon" aria-hidden="true">
                <Building2 size={26} strokeWidth={1.6} />
              </div>
              <h3 className="pd-state-title">No {buildingLabel.plural} Added Yet</h3>
              <p className="pd-state-text">
                Begin structuring this property by adding its first {buildingLabel.single}.
              </p>
              <Link href={`/buildings?propertyId=${property._id}`} className="pd-btn pd-btn--outline-primary">
                <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
                <span>Add {buildingLabel.single}</span>
              </Link>
            </div>
          ) : (
            <div className="pd-buildings-grid">
              {buildings.map(bldg => {
                const bldgFloors = floors.filter(f => f.buildingId?._id === bldg._id || f.buildingId === bldg._id);
                const bldgUnits = units.filter(u => u.buildingId?._id === bldg._id || u.buildingId === bldg._id);
                return (
                  <article key={bldg._id} className="pd-bldg-card">
                    <div className="pd-bldg-body">
                      <div className="pd-bldg-top">
                        <span className="pd-code-pill">CODE: {bldg.code}</span>
                        <span className="pd-status-badge is-active">{bldg.status}</span>
                      </div>
                      <h3 className="pd-bldg-title">{bldg.name}</h3>
                      <div className="pd-bldg-type">
                        Type: <strong>{bldg.buildingType || 'Block'}</strong>
                      </div>
                      <div className="pd-bldg-metrics">
                        <div className="pd-bldg-metric">
                          <Layers size={13} strokeWidth={1.9} aria-hidden="true" />
                          <span>
                            Floors: <strong>{bldgFloors.length || bldg.totalFloors || 0}</strong>
                          </span>
                        </div>
                        <div className="pd-bldg-metric">
                          <DoorOpen size={13} strokeWidth={1.9} aria-hidden="true" />
                          <span>
                            Units: <strong>{bldgUnits.length || bldg.totalUnits || 0}</strong>
                          </span>
                        </div>
                        <div className="pd-bldg-metric">
                          <UserCheck size={13} strokeWidth={1.9} aria-hidden="true" />
                          <span>
                            Manager: <strong>{bldg.managerName || '—'}</strong>
                          </span>
                        </div>
                        <div className="pd-bldg-metric">
                          <TrendingUp size={13} strokeWidth={1.9} aria-hidden="true" />
                          <span>
                            Lifts: <strong>{bldg.liftCount || 1}</strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pd-bldg-footer">
                      <span className="pd-bldg-occ">
                        Occupied: <strong>{bldgUnits.filter(u => u.occupancyStatus === 'OCCUPIED').length}</strong>
                      </span>
                      <Link href={`/floors?buildingId=${bldg._id}`} className="pd-btn pd-btn--outline-primary pd-btn--sm">
                        <span>View Floors</span>
                        <ChevronRight size={13} strokeWidth={2.2} aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: FLOORS */}
      {activeTab === 'floors' && (
        <div className="pd-table-card">
          <div className="pd-table-head">
            <h2 className="pd-section-title">Configured Floors ({floors.length})</h2>
            <Link href={`/floors?propertyId=${property._id}`} className="pd-btn pd-btn--primary">
              <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>Add Floor</span>
            </Link>
          </div>
          <div className="pd-table-scroll">
            <table className="pd-table">
              <thead>
                <tr>
                  <th>Floor Number</th>
                  <th>Floor Name</th>
                  <th>Building</th>
                  <th>Floor Type</th>
                  <th>Units Count</th>
                  <th>Floor Manager</th>
                  <th>Status</th>
                  <th className="pd-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {floors.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="pd-table-empty">
                      No floors configured yet.
                    </td>
                  </tr>
                ) : (
                  floors.map(floor => {
                    const floorUnits = units.filter(u => u.floorId?._id === floor._id || u.floorId === floor._id);
                    return (
                      <tr key={floor._id}>
                        <td>
                          <span className="pd-code-pill">Level {floor.floorNumber}</span>
                        </td>
                        <td className="pd-cell-strong">{floor.floorName}</td>
                        <td>{floor.buildingId?.name || '—'}</td>
                        <td>
                          <span className="pd-soft-pill">{floor.floorType || 'STANDARD_FLOOR'}</span>
                        </td>
                        <td>
                          <strong>{floorUnits.length}</strong> {unitLabel.plural}
                        </td>
                        <td>{floor.floorManager || '—'}</td>
                        <td>
                          <span className={`pd-status-badge ${floor.status === 'ACTIVE' ? 'is-active' : 'is-inactive'}`}>
                            {floor.status}
                          </span>
                        </td>
                        <td className="pd-right">
                          <Link href={`/units?floorId=${floor._id}`} className="pd-btn pd-btn--outline-primary pd-btn--sm">
                            <span>View Units</span>
                            <ChevronRight size={13} strokeWidth={2.2} aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: UNITS & SPACES */}
      {activeTab === 'units' && (
        <div className="pd-table-card">
          <div className="pd-table-head">
            <h2 className="pd-section-title">
              All {unitLabel.plural} ({units.length})
            </h2>
            <Link href={`/units?propertyId=${property._id}`} className="pd-btn pd-btn--primary">
              <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>Add {unitLabel.single}</span>
            </Link>
          </div>
          <div className="pd-table-scroll">
            <table className="pd-table">
              <thead>
                <tr>
                  <th>Unit/Space No</th>
                  <th>Type</th>
                  <th>Building &amp; Floor</th>
                  <th>Area</th>
                  <th>Current Occupant</th>
                  <th>Status</th>
                  <th>Rent / Fee</th>
                  <th className="pd-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {units.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="pd-table-empty">
                      No units or spaces configured yet.
                    </td>
                  </tr>
                ) : (
                  units.map(unit => {
                    const occupantName =
                      unit.currentResidentId?.name ||
                      unit.currentTenantCompanyId?.companyName ||
                      unit.currentMemberId?.memberName ||
                      unit.residentName ||
                      unit.tenantCompany ||
                      unit.assignedMemberName ||
                      '—';

                    return (
                      <tr key={unit._id}>
                        <td>
                          <div className="pd-cell-strong">{unit.unitNumber || unit.flatNumber || unit.spaceNumber}</div>
                          {unit.unitName && <div className="pd-cell-sub">{unit.unitName}</div>}
                        </td>
                        <td>
                          <span className="pd-soft-pill">
                            {unit.unitType || unit.bhkType || unit.commercialUnitType || unit.spaceType || 'STANDARD'}
                          </span>
                        </td>
                        <td>
                          <div>{unit.buildingId?.name || '—'}</div>
                          <div className="pd-cell-sub">Floor {unit.floorId?.floorNumber || '—'}</div>
                        </td>
                        <td>{unit.carpetArea || unit.builtUpArea ? `${unit.carpetArea || unit.builtUpArea} sq.ft` : '—'}</td>
                        <td className="pd-cell-strong">{occupantName}</td>
                        <td>
                          <span
                            className={`pd-status-badge ${
                              unit.occupancyStatus === 'OCCUPIED'
                                ? 'is-active'
                                : unit.occupancyStatus === 'VACANT'
                                  ? 'is-neutral'
                                  : 'is-warning'
                            }`}
                          >
                            {unit.occupancyStatus}
                          </span>
                        </td>
                        <td className="pd-cell-strong">
                          {unit.monthlyRent || unit.monthlyMaintenanceAmount || unit.monthlyPrice
                            ? `₹${(unit.monthlyRent || unit.monthlyMaintenanceAmount || unit.monthlyPrice).toLocaleString()}`
                            : '—'}
                        </td>
                        <td className="pd-right">
                          <Link href={`/units/${unit._id}`} className="pd-btn pd-btn--secondary pd-btn--sm">
                            <span>Details</span>
                            <ChevronRight size={13} strokeWidth={2.2} aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: ANALYTICS & OCCUPANCY */}
      {activeTab === 'analytics' && (
        <div className="pd-analytics-grid">
          <article className="pd-panel pd-panel--center">
            <h2 className="pd-analytics-heading">Overall Occupancy</h2>
            <div className="pd-ring-wrap">
              <div className="pd-ring">{occupancyRate}%</div>
            </div>
            <div className="pd-occ-legend">
              <div className="pd-occ-stat">
                <span className="pd-status-badge is-active">{occupiedUnits}</span>
                <span className="pd-spec-label">Occupied</span>
              </div>
              <div className="pd-occ-stat">
                <span className="pd-status-badge is-warning">{vacantUnits}</span>
                <span className="pd-spec-label">Vacant</span>
              </div>
              <div className="pd-occ-stat">
                <span className="pd-status-badge is-neutral">{reservedUnits + maintenanceUnits}</span>
                <span className="pd-spec-label">Other</span>
              </div>
            </div>
          </article>

          <article className="pd-panel">
            <h2 className="pd-panel-title">Building-Wise Capacity Breakdown</h2>
            {buildings.length === 0 ? (
              <p className="pd-state-text">No building capacity data available.</p>
            ) : (
              <div className="pd-progress-list">
                {buildings.map(bldg => {
                  const bldgUnits = units.filter(u => u.buildingId?._id === bldg._id || u.buildingId === bldg._id);
                  const bldgOccupied = bldgUnits.filter(u => u.occupancyStatus === 'OCCUPIED').length;
                  const pct = bldgUnits.length > 0 ? Math.round((bldgOccupied / bldgUnits.length) * 100) : 0;
                  return (
                    <div key={bldg._id} className="pd-progress-item">
                      <div className="pd-progress-head">
                        <span>
                          {bldg.name} ({bldg.code})
                        </span>
                        <span>
                          {bldgOccupied} / {bldgUnits.length} units ({pct}%)
                        </span>
                      </div>
                      <div className="pd-progress-track">
                        <div className="pd-progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </article>
        </div>
      )}

      <style jsx global>{`
        .pd-page {
          width: 100%;
          max-width: 100%;
          overflow-x: hidden;
        }

        /* Breadcrumb */
        .pd-breadcrumb {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px;
          margin-bottom: 12px;
          font-size: 0.78rem;
        }

        .pd-crumb-link {
          color: var(--pms-text-muted);
          text-decoration: none;
          transition: color 0.14s ease;
        }

        .pd-crumb-link:hover { color: var(--pms-primary); }
        .pd-crumb-sep { color: var(--pms-border); flex-shrink: 0; }
        .pd-crumb-current { color: var(--pms-primary); font-weight: 600; }

        /* Hero Container */
        .pd-hero-card {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          border-radius: 14px;
          overflow: hidden;
          margin-bottom: 16px;
          box-shadow: 0 2px 10px -4px color-mix(in srgb, var(--pms-text-main) 6%, transparent);
        }

        .pd-hero-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
          padding: 18px 20px 16px;
          background-color: color-mix(in srgb, var(--pms-bg) 55%, var(--pms-card-bg));
          border-bottom: 1px solid var(--pms-border);
        }

        .pd-hero-info { min-width: 0; flex: 1 1 320px; }

        .pd-hero-title-row {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 7px;
        }

        .pd-hero-title {
          margin: 0;
          font-family: 'Poppins', sans-serif;
          font-size: clamp(1.3rem, 1.9vw, 1.55rem);
          font-weight: 700;
          letter-spacing: -0.02em;
          line-height: 1.2;
          color: var(--pms-text-main);
        }

        .pd-hero-meta {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          font-size: 0.78rem;
          color: var(--pms-secondary);
        }

        .pd-code-pill {
          display: inline-flex;
          align-items: center;
          padding: 2px 8px;
          border-radius: 6px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          color: var(--pms-text-main);
          font-family: monospace;
          font-size: 0.7rem;
          font-weight: 600;
          white-space: nowrap;
        }

        .pd-location-line {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          line-height: 1.35;
        }

        .pd-location-icon {
          color: var(--pms-primary);
          flex-shrink: 0;
        }

        .pd-hero-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }

        /* Shared Badges & Buttons */
        .pd-type-badge {
          display: inline-flex;
          align-items: center;
          padding: 3px 8px;
          border-radius: 6px;
          font-size: 0.65rem;
          font-weight: 700;
          letter-spacing: 0.04em;
          white-space: nowrap;
        }

        .pd-type-badge.is-residential { background-color: var(--pms-primary); color: var(--pms-card-bg); }
        .pd-type-badge.is-commercial { background-color: color-mix(in srgb, var(--pms-primary) 16%, var(--pms-card-bg)); color: var(--pms-primary-hover); }
        .pd-type-badge.is-coworking { background-color: var(--pms-success); color: var(--pms-card-bg); }

        .pd-status-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 3px 9px;
          border-radius: 999px;
          font-size: 0.65rem;
          font-weight: 700;
          letter-spacing: 0.02em;
          white-space: nowrap;
        }

        .pd-status-badge.is-active { background-color: color-mix(in srgb, var(--pms-success) 14%, var(--pms-card-bg)); color: var(--pms-success); }
        .pd-status-badge.is-warning { background-color: color-mix(in srgb, var(--pms-warning) 18%, var(--pms-card-bg)); color: var(--pms-text-main); }
        .pd-status-badge.is-inactive { background-color: color-mix(in srgb, var(--pms-danger) 12%, var(--pms-card-bg)); color: var(--pms-danger); }
        .pd-status-badge.is-neutral { background-color: var(--pms-bg); color: var(--pms-secondary); border: 1px solid var(--pms-border); }

        .pd-soft-pill {
          display: inline-flex;
          align-items: center;
          padding: 2px 8px;
          border-radius: 6px;
          background-color: var(--pms-bg);
          border: 1px solid var(--pms-border);
          color: var(--pms-secondary);
          font-size: 0.68rem;
          font-weight: 600;
        }

        .pd-btn {
          height: 36px;
          padding: 0 14px;
          border-radius: 9px;
          font-size: 0.8rem;
          font-weight: 600;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          white-space: nowrap;
          transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, transform 0.14s ease;
        }

        .pd-btn--sm { height: 30px; padding: 0 10px; font-size: 0.74rem; border-radius: 8px; }

        .pd-btn--primary {
          background-color: var(--pms-primary);
          border: 1px solid var(--pms-primary);
          color: var(--pms-card-bg);
          box-shadow: 0 4px 12px -4px color-mix(in srgb, var(--pms-primary) 42%, transparent);
        }

        .pd-btn--primary:hover { background-color: var(--pms-primary-hover); border-color: var(--pms-primary-hover); color: var(--pms-card-bg); }

        .pd-btn--secondary {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          color: var(--pms-secondary);
        }

        .pd-btn--secondary:hover { background-color: var(--pms-bg); border-color: var(--pms-secondary); color: var(--pms-text-main); }

        .pd-btn--outline-primary {
          background-color: var(--pms-card-bg);
          border: 1px solid color-mix(in srgb, var(--pms-primary) 48%, var(--pms-border));
          color: var(--pms-primary);
        }

        .pd-btn--outline-primary:hover { background-color: var(--pms-primary); border-color: var(--pms-primary); color: var(--pms-card-bg); }

        /* Balanced KPI Strip */
        .pd-kpi-grid {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 10px;
          padding: 14px 18px;
          border-bottom: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
        }

        .pd-kpi-card {
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 8px;
          padding: 11px 12px;
          border-radius: 10px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          transition: border-color 0.15s ease, background-color 0.15s ease;
        }

        .pd-kpi-card:hover {
          background-color: var(--pms-card-bg);
          border-color: color-mix(in srgb, var(--pms-primary) 35%, var(--pms-border));
        }

        .pd-kpi-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 6px;
        }

        .pd-kpi-label {
          font-size: 0.72rem;
          font-weight: 500;
          color: var(--pms-text-muted);
          line-height: 1.25;
        }

        .pd-kpi-icon {
          width: 24px;
          height: 24px;
          border-radius: 6px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .pd-kpi-icon--primary { background-color: color-mix(in srgb, var(--pms-primary) 12%, var(--pms-card-bg)); color: var(--pms-primary); }
        .pd-kpi-icon--default { background-color: color-mix(in srgb, var(--pms-secondary) 12%, var(--pms-card-bg)); color: var(--pms-secondary); }
        .pd-kpi-icon--success { background-color: color-mix(in srgb, var(--pms-success) 14%, var(--pms-card-bg)); color: var(--pms-success); }
        .pd-kpi-icon--warning { background-color: color-mix(in srgb, var(--pms-warning) 18%, var(--pms-card-bg)); color: var(--pms-warning); }

        .pd-kpi-value {
          font-family: 'Poppins', sans-serif;
          font-size: 1.3rem;
          font-weight: 700;
          line-height: 1.1;
          letter-spacing: -0.02em;
          color: var(--pms-text-main);
        }

        .pd-kpi-value--primary { color: var(--pms-primary); }
        .pd-kpi-value--success { color: var(--pms-success); }
        .pd-kpi-value--warning { color: var(--pms-warning); }

        /* Navigation Tabs */
        .pd-tabs {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 0 18px;
          background-color: var(--pms-card-bg);
          overflow-x: auto;
          scrollbar-width: none;
        }

        .pd-tabs::-webkit-scrollbar { display: none; }

        .pd-tab {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 11px 12px;
          border: none;
          border-bottom: 2px solid transparent;
          background: transparent;
          color: var(--pms-secondary);
          font-size: 0.8rem;
          font-weight: 500;
          white-space: nowrap;
          cursor: pointer;
          transition: color 0.15s ease, border-color 0.15s ease;
        }

        .pd-tab:hover { color: var(--pms-text-main); }
        .pd-tab.is-active { color: var(--pms-primary); font-weight: 600; border-bottom-color: var(--pms-primary); }

        /* Overview Panels */
        .pd-overview-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }

        .pd-panel {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          border-radius: 14px;
          padding: 18px 20px;
          box-shadow: 0 2px 10px -4px color-mix(in srgb, var(--pms-text-main) 6%, transparent);
        }

        .pd-panel--full { grid-column: span 2; }
        .pd-panel--center { text-align: center; }

        .pd-panel-title {
          display: flex;
          align-items: center;
          gap: 9px;
          margin: 0 0 16px;
          font-family: 'Poppins', sans-serif;
          font-size: 0.96rem;
          font-weight: 600;
          color: var(--pms-text-main);
        }

        .pd-panel-icon {
          width: 28px;
          height: 28px;
          border-radius: 8px;
          background-color: color-mix(in srgb, var(--pms-primary) 11%, var(--pms-card-bg));
          color: var(--pms-primary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .pd-spec-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px 18px;
        }

        .pd-spec-item {
          display: flex;
          flex-direction: column;
          gap: 3px;
          min-width: 0;
        }

        .pd-spec-label {
          font-size: 0.72rem;
          font-weight: 500;
          color: var(--pms-text-muted);
          line-height: 1.3;
        }

        .pd-spec-value {
          font-size: 0.84rem;
          font-weight: 600;
          color: var(--pms-text-main);
          line-height: 1.35;
        }

        .pd-spec-value--primary { color: var(--pms-primary); }
        .pd-spec-value--danger { color: var(--pms-danger); }
        .pd-spec-value--break { word-break: break-word; }
        .pd-spec-sub { font-size: 0.76rem; color: var(--pms-secondary); }

        .pd-spec-divider {
          height: 1px;
          background-color: var(--pms-border);
          margin: 14px 0;
        }

        .pd-spec-desc {
          margin: 0;
          font-size: 0.82rem;
          line-height: 1.5;
          color: var(--pms-secondary);
        }

        /* Operations Modules (Balanced 3x3 Grid) */
        .pd-modules-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
        }

        .pd-module-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 11px 13px;
          border-radius: 10px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          transition: border-color 0.15s ease, background-color 0.15s ease;
        }

        .pd-module-card.is-active:hover {
          background-color: var(--pms-card-bg);
          border-color: color-mix(in srgb, var(--pms-primary) 35%, var(--pms-border));
        }

        .pd-module-card.is-off {
          opacity: 0.6;
          background-color: var(--pms-card-bg);
        }

        .pd-module-main {
          display: flex;
          align-items: center;
          gap: 9px;
          min-width: 0;
        }

        .pd-module-icon {
          width: 28px;
          height: 28px;
          border-radius: 7px;
          background-color: color-mix(in srgb, var(--pms-primary) 10%, var(--pms-card-bg));
          color: var(--pms-primary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .pd-module-card.is-off .pd-module-icon {
          background-color: var(--pms-bg);
          color: var(--pms-text-muted);
        }

        .pd-module-label {
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--pms-text-main);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .pd-module-status {
          font-size: 0.64rem;
          font-weight: 700;
          padding: 3px 8px;
          border-radius: 999px;
          flex-shrink: 0;
        }

        .pd-module-status.is-active {
          background-color: color-mix(in srgb, var(--pms-success) 14%, var(--pms-card-bg));
          color: var(--pms-success);
        }

        .pd-module-status.is-off {
          background-color: var(--pms-bg);
          color: var(--pms-text-muted);
        }

        /* Buildings Tab */
        .pd-section { display: flex; flex-direction: column; gap: 14px; }
        .pd-section-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
        .pd-section-title { margin: 0; font-family: 'Poppins', sans-serif; font-size: 1rem; font-weight: 600; color: var(--pms-text-main); }

        .pd-buildings-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 14px;
        }

        .pd-bldg-card {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          border-radius: 14px;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          transition: border-color 0.16s ease, box-shadow 0.16s ease;
        }

        .pd-bldg-card:hover {
          border-color: color-mix(in srgb, var(--pms-primary) 35%, var(--pms-border));
          box-shadow: 0 8px 20px -10px color-mix(in srgb, var(--pms-text-main) 10%, transparent);
        }

        .pd-bldg-body { padding: 16px 18px; flex: 1 1 auto; }
        .pd-bldg-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
        .pd-bldg-title { margin: 0 0 4px; font-family: 'Poppins', sans-serif; font-size: 1rem; font-weight: 600; color: var(--pms-text-main); }
        .pd-bldg-type { font-size: 0.76rem; color: var(--pms-text-muted); margin-bottom: 12px; }
        .pd-bldg-metrics { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 0.78rem; color: var(--pms-secondary); }
        .pd-bldg-metric { display: inline-flex; align-items: center; gap: 6px; }
        .pd-bldg-metric strong { color: var(--pms-text-main); }

        .pd-bldg-footer {
          padding: 10px 18px;
          border-top: 1px solid var(--pms-border);
          background-color: color-mix(in srgb, var(--pms-bg) 45%, var(--pms-card-bg));
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .pd-bldg-occ { font-size: 0.76rem; color: var(--pms-text-muted); }
        .pd-bldg-occ strong { color: var(--pms-text-main); }

        /* Floors & Units Tables */
        .pd-table-card {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          border-radius: 14px;
          overflow: hidden;
        }

        .pd-table-head {
          padding: 14px 18px;
          border-bottom: 1px solid var(--pms-border);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }

        .pd-table-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }

        .pd-table {
          width: 100%;
          border-collapse: collapse;
          margin: 0;
        }

        .pd-table thead th {
          padding: 11px 14px;
          background-color: var(--pms-bg);
          border-bottom: 1px solid var(--pms-border);
          font-size: 0.7rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: var(--pms-secondary);
          white-space: nowrap;
        }

        .pd-table tbody td {
          padding: 12px 14px;
          border-bottom: 1px solid var(--pms-border);
          vertical-align: middle;
          font-size: 0.82rem;
          color: var(--pms-text-main);
        }

        .pd-table tbody tr:last-child td { border-bottom: none; }
        .pd-table tbody tr:hover { background-color: color-mix(in srgb, var(--pms-bg) 65%, var(--pms-card-bg)); }
        .pd-table-empty { text-align: center; padding: 2rem !important; color: var(--pms-text-muted); }
        .pd-cell-strong { font-weight: 600; color: var(--pms-text-main); }
        .pd-cell-sub { font-size: 0.72rem; color: var(--pms-text-muted); }
        .pd-right { text-align: right; }

        /* Analytics Tab */
        .pd-analytics-grid {
          display: grid;
          grid-template-columns: 320px minmax(0, 1fr);
          gap: 16px;
        }

        .pd-analytics-heading {
          margin: 0 0 16px;
          font-size: 0.76rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--pms-text-muted);
        }

        .pd-ring-wrap {
          width: 132px;
          height: 132px;
          margin: 0 auto 18px;
        }

        .pd-ring {
          width: 100%;
          height: 100%;
          border-radius: 50%;
          border: 6px solid var(--pms-primary);
          background-color: color-mix(in srgb, var(--pms-primary) 5%, var(--pms-card-bg));
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Poppins', sans-serif;
          font-size: 1.75rem;
          font-weight: 700;
          color: var(--pms-text-main);
        }

        .pd-occ-legend {
          display: flex;
          justify-content: space-around;
          gap: 8px;
        }

        .pd-occ-stat {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 5px;
        }

        .pd-progress-list {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .pd-progress-head {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--pms-text-main);
          margin-bottom: 6px;
        }

        .pd-progress-track {
          height: 8px;
          border-radius: 999px;
          background-color: var(--pms-bg);
          overflow: hidden;
        }

        .pd-progress-fill {
          height: 100%;
          border-radius: 999px;
          background-color: var(--pms-primary);
          transition: width 0.25s ease;
        }

        /* Empty / Loading States */
        .pd-state-box {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 3.5rem 1.5rem;
          gap: 8px;
        }

        .pd-state-box--card {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          border-radius: 14px;
        }

        .pd-state-icon {
          width: 54px;
          height: 54px;
          border-radius: 50%;
          background-color: var(--pms-bg);
          color: var(--pms-secondary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 4px;
        }

        .pd-state-title { margin: 0; font-size: 1.05rem; font-weight: 600; color: var(--pms-text-main); }
        .pd-state-text { margin: 0 0 6px; font-size: 0.84rem; color: var(--pms-text-muted); }

        /* Responsive */
        @media (max-width: 1199.98px) {
          .pd-kpi-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
          .pd-buildings-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .pd-analytics-grid { grid-template-columns: 1fr; }
        }

        @media (max-width: 991.98px) {
          .pd-overview-grid { grid-template-columns: 1fr; }
          .pd-panel--full { grid-column: span 1; }
          .pd-modules-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }

        @media (max-width: 767.98px) {
          .pd-hero-header { padding: 14px 16px; }
          .pd-hero-actions { width: 100%; }
          .pd-hero-actions .pd-btn { flex: 1 1 0; }
          .pd-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); padding: 12px 14px; }
          .pd-tabs { padding: 0 10px; }
          .pd-panel { padding: 16px; }
          .pd-spec-grid { grid-template-columns: 1fr; gap: 12px; }
          .pd-modules-grid { grid-template-columns: 1fr; }
          .pd-buildings-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </section>
  );
}
