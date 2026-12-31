'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  Plus,
  Search,
  ChevronDown,
  Building2,
  Pencil,
  Info,
  MapPin,
  Phone,
  UserCheck,
  SlidersHorizontal,
  ArrowLeft,
  ArrowRight,
  Check,
  X,
  AlertTriangle,
  Car,
  Receipt,
  Wrench,
  Cpu,
  CalendarCheck2,
  Bell,
  MessageSquare,
  ShieldCheck,
  Eye,
  type LucideIcon,
} from 'lucide-react';
import { apiClient } from '../../lib/apiClient';
import { useAuth } from '../../context/AuthContext';
import { ConfirmationModal } from '../../components/common/ConfirmationModal';
import { CustomSelect } from '../../components/common/CustomSelect';
import { PropertyCard, type PropertyItem } from '../../components/properties/PropertyCard';

type ModalTab = 'basic' | 'address' | 'contacts' | 'management' | 'modules' | 'preview';

const MODAL_TABS: Array<{ key: ModalTab; label: string; icon: LucideIcon }> = [
  { key: 'basic', label: 'Basic Details', icon: Info },
  { key: 'address', label: 'Address', icon: MapPin },
  { key: 'contacts', label: 'Contacts', icon: Phone },
  { key: 'management', label: 'Management & Specs', icon: UserCheck },
  { key: 'modules', label: 'Module Settings', icon: SlidersHorizontal },
  { key: 'preview', label: 'Preview', icon: Eye },
];

const MODULE_ITEMS: Array<{ key: string; label: string; icon: LucideIcon }> = [
  { key: 'visitor', label: 'Visitor & Gate Pass Management', icon: UserCheck },
  { key: 'parking', label: 'Parking & Vehicle Management', icon: Car },
  { key: 'billing', label: 'Automated Billing & Invoices', icon: Receipt },
  { key: 'complaints', label: 'Helpdesk & Complaints SLA', icon: Wrench },
  { key: 'amc', label: 'AMC & Asset Maintenance', icon: Cpu },
  { key: 'bookings', label: 'Amenity & Meeting Room Bookings', icon: CalendarCheck2 },
  { key: 'notifications', label: 'Broadcasting & Alerts', icon: Bell },
  { key: 'chat', label: 'Internal Community Chat', icon: MessageSquare },
  { key: 'accessControl', label: 'Smart Access Control & RFID', icon: ShieldCheck },
];

const PROPERTY_STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Active', hint: 'Open for occupancy & operations' },
  { value: 'DRAFT', label: 'Draft', hint: 'Setup in progress' },
  { value: 'UNDER_MAINTENANCE', label: 'Under Maintenance', hint: 'Temporarily restricted' },
  { value: 'INACTIVE', label: 'Inactive', hint: 'Archived from daily ops' },
];

const generatePropertyCode = (name: string, existingCodes: string[] = []): string => {
  const base = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 12)
    .replace(/-$/, '');

  if (!base) return '';

  const usedCodes = new Set(existingCodes.map((c) => (c || '').toUpperCase()));
  let seq = 1;
  while (usedCodes.has(`${base}-${String(seq).padStart(3, '0')}`)) {
    seq += 1;
  }
  return `${base}-${String(seq).padStart(3, '0')}`;
};

export default function PropertiesPage() {
  const { organisation, user } = useAuth();
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ModalTab>('basic');

  // Filter states
  const [activeTypeFilter, setActiveTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cityFilter, setCityFilter] = useState<string>('ALL');

  const [submitting, setSubmitting] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedPropForArchive, setSelectedPropForArchive] = useState<PropertyItem | null>(null);

  const orgType = organisation?.type?.toUpperCase() || '';

  // Allowed property types strictly based on the logged-in Organisation's type
  const allowedPropertyTypes = useMemo(() => {
    if (user?.isPlatformAdmin || !orgType || orgType === 'MIXED' || orgType === 'ENTERPRISE') {
      return [
        { value: 'RESIDENTIAL', label: 'Residential (Apartments & Communities)' },
        { value: 'COMMERCIAL', label: 'Commercial (Tech Park & Corporate Offices)' },
        { value: 'COWORKING', label: 'Co-working (Flexible Desks & Cabins)' },
      ];
    }
    if (orgType === 'COMMERCIAL') {
      return [{ value: 'COMMERCIAL', label: 'Commercial (Tech Park & Corporate Offices)' }];
    }
    if (orgType === 'COWORKING') {
      return [{ value: 'COWORKING', label: 'Co-working (Flexible Desks & Cabins)' }];
    }
    if (orgType === 'RESIDENTIAL') {
      return [{ value: 'RESIDENTIAL', label: 'Residential (Apartments & Communities)' }];
    }
    return [{ value: orgType, label: orgType }];
  }, [orgType, user?.isPlatformAdmin]);

  const getInitialFormState = () => ({
    name: '',
    code: '',
    propertyType: allowedPropertyTypes[0]?.value || orgType || 'RESIDENTIAL',
    description: '',
    logoUrl: '',
    coverImageUrl: '',
    status: 'ACTIVE',

    // Address
    address: organisation?.address || '',
    addressLine2: '',
    landmark: '',
    area: '',
    city: organisation?.city || '',
    state: organisation?.state || '',
    country: organisation?.country || 'India',
    pincode: organisation?.pincode || '',
    latitude: '',
    longitude: '',

    // Contacts
    propertyEmail: '',
    propertyPhone: '',
    emergencyContact: '',
    officeContactPerson: '',
    officeWorkingHours: '24/7',

    // Management & Area
    managerName: '',
    managerContact: '',
    financeManager: '',
    maintenanceManager: '',
    securityManager: '',
    startDate: '',
    totalLandArea: '',
    totalBuiltUpArea: '',
    commonArea: '',
    operatingHours: '24/7',

    // Modules
    modules: {
      visitor: true,
      parking: true,
      billing: true,
      complaints: true,
      amc: true,
      bookings: true,
      notifications: true,
      chat: true,
      accessControl: true,
    },
  });

  const [formData, setFormData] = useState(getInitialFormState);

  // Prevent background page scroll and support Escape key while Add/Edit modal is open
  useEffect(() => {
    if (!showModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        setShowModal(false);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [showModal, submitting]);

  const handleOpenCreateModal = () => {
    setErrorMsg(null);
    setModalMode('create');
    setEditingId(null);
    setCodeManuallyEdited(false);
    setActiveTab('basic');
    setFormData(getInitialFormState());
    setShowModal(true);
  };

  const handleOpenEditModal = (prop: PropertyItem) => {
    setErrorMsg(null);
    setModalMode('edit');
    setEditingId(prop._id);
    setCodeManuallyEdited(true);
    setActiveTab('basic');
    setFormData({
      name: prop.name || '',
      code: prop.code || '',
      propertyType: prop.propertyType || allowedPropertyTypes[0]?.value || 'RESIDENTIAL',
      description: prop.description || '',
      logoUrl: prop.logoUrl || '',
      coverImageUrl: prop.coverImageUrl || '',
      status: prop.status || 'ACTIVE',
      address: prop.address || '',
      addressLine2: prop.addressLine2 || '',
      landmark: prop.landmark || '',
      area: prop.area || '',
      city: prop.city || '',
      state: prop.state || '',
      country: prop.country || 'India',
      pincode: prop.pincode || '',
      latitude: prop.latitude != null ? String(prop.latitude) : '',
      longitude: prop.longitude != null ? String(prop.longitude) : '',
      propertyEmail: prop.propertyEmail || '',
      propertyPhone: prop.propertyPhone || '',
      emergencyContact: prop.emergencyContact || '',
      officeContactPerson: prop.officeContactPerson || '',
      officeWorkingHours: prop.officeWorkingHours || '24/7',
      managerName: prop.managerName || '',
      managerContact: prop.managerContact || '',
      financeManager: prop.financeManager || '',
      maintenanceManager: prop.maintenanceManager || '',
      securityManager: prop.securityManager || '',
      startDate: prop.startDate ? prop.startDate.split('T')[0] : '',
      totalLandArea: prop.totalLandArea != null ? String(prop.totalLandArea) : '',
      totalBuiltUpArea: prop.totalBuiltUpArea != null ? String(prop.totalBuiltUpArea) : '',
      commonArea: prop.commonArea != null ? String(prop.commonArea) : '',
      operatingHours: prop.operatingHours || '24/7',
      modules: {
        visitor: prop.modules?.visitor !== false,
        parking: prop.modules?.parking !== false,
        billing: prop.modules?.billing !== false,
        complaints: prop.modules?.complaints !== false,
        amc: prop.modules?.amc !== false,
        bookings: prop.modules?.bookings !== false,
        notifications: prop.modules?.notifications !== false,
        chat: prop.modules?.chat !== false,
        accessControl: prop.modules?.accessControl !== false,
      },
    });
    setShowModal(true);
  };

  const loadProperties = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/properties');
      if (res.data.success) {
        setProperties(res.data.data || []);
      }
    } catch (err) {
      console.error('Failed to load properties', err);
      toast.error('Failed to load properties portfolio.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProperties();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentIdx = MODAL_TABS.findIndex(t => t.key === activeTab);
    if (currentIdx < MODAL_TABS.length - 1) {
      setActiveTab(MODAL_TABS[currentIdx + 1].key);
      return;
    }

    if (!formData.name.trim()) {
      const msg = 'Property Name is required.';
      setErrorMsg(msg);
      toast.error(msg);
      setActiveTab('basic');
      return;
    }
    if (!formData.code.trim()) {
      const msg = 'Property Code is required.';
      setErrorMsg(msg);
      toast.error(msg);
      setActiveTab('basic');
      return;
    }
    if (!formData.address.trim() || !formData.city.trim() || !formData.state.trim() || !formData.pincode.trim()) {
      const msg = 'Please complete Address Line 1, City, State, and PIN / Postal Code.';
      setErrorMsg(msg);
      toast.error(msg);
      setActiveTab('address');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const payload: any = {
      ...formData,
      code: formData.code.trim().toUpperCase(),
      latitude: formData.latitude ? Number(formData.latitude) : null,
      longitude: formData.longitude ? Number(formData.longitude) : null,
      totalLandArea: formData.totalLandArea ? Number(formData.totalLandArea) : 0,
      totalBuiltUpArea: formData.totalBuiltUpArea ? Number(formData.totalBuiltUpArea) : 0,
      commonArea: formData.commonArea ? Number(formData.commonArea) : 0,
    };

    try {
      if (modalMode === 'create') {
        const res = await apiClient.post('/properties', payload);
        if (res.data.success) {
          toast.success(`"${payload.name}" created successfully.`);
          setShowModal(false);
          loadProperties();
        }
      } else if (modalMode === 'edit' && editingId) {
        const res = await apiClient.put(`/properties/${editingId}`, payload);
        if (res.data.success) {
          toast.success(`"${payload.name}" updated successfully.`);
          setShowModal(false);
          loadProperties();
        }
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to save property';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleArchiveProperty = async () => {
    if (!selectedPropForArchive) return;
    setArchiving(true);
    try {
      const res = await apiClient.delete(`/properties/${selectedPropForArchive._id}`);
      if (res.data.success) {
        toast.success(`"${selectedPropForArchive.name}" has been archived.`);
        setSelectedPropForArchive(null);
        loadProperties();
      } else {
        toast.error(res.data?.message || 'Failed to archive property.');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to archive property.');
    } finally {
      setArchiving(false);
    }
  };

  // Available unique cities for filtering
  const availableCities = useMemo(() => {
    const set = new Set<string>();
    properties.forEach(p => {
      if (p.city) set.add(p.city);
    });
    return Array.from(set).sort();
  }, [properties]);

  const filteredProperties = useMemo(() => {
    return properties.filter(p => {
      if (activeTypeFilter !== 'ALL' && p.propertyType !== activeTypeFilter) return false;
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (cityFilter !== 'ALL' && p.city !== cityFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = p.name?.toLowerCase().includes(q);
        const matchesCode = p.code?.toLowerCase().includes(q);
        const matchesManager = p.managerName?.toLowerCase().includes(q);
        const matchesCity = p.city?.toLowerCase().includes(q);
        if (!matchesName && !matchesCode && !matchesManager && !matchesCity) return false;
      }
      return true;
    });
  }, [properties, activeTypeFilter, statusFilter, cityFilter, searchQuery]);

  const hasActiveFilters =
    activeTypeFilter !== 'ALL' || statusFilter !== 'ALL' || cityFilter !== 'ALL' || searchQuery.trim() !== '';

  const activeTabIndex = MODAL_TABS.findIndex(t => t.key === activeTab);
  const isLastTab = activeTabIndex === MODAL_TABS.length - 1;

  return (
    <section className="prop-page" aria-label="Properties and Portfolios">
      {/* Page Header */}
      <header className="prop-header">
        <div className="prop-heading-wrap">
          <div className="prop-title-row">
            <h1 className="prop-title">Properties &amp; Portfolios</h1>
            {organisation?.name && (
              <span className="prop-org-chip">
                {organisation.name}
                {orgType ? ` • ${orgType}` : ''}
              </span>
            )}
          </div>
          <p className="prop-subtitle">
            Master real estate management, infrastructure scoping, and dynamic hierarchies
          </p>
        </div>

        <button type="button" onClick={handleOpenCreateModal} className="prop-add-btn">
          <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
          <span>Add Property</span>
        </button>
      </header>

      {/* Filter & Search Toolbar */}
      <div className="prop-toolbar">
        <div className="prop-type-tabs" role="tablist" aria-label="Property categories">
          <button
            type="button"
            role="tab"
            aria-selected={activeTypeFilter === 'ALL'}
            onClick={() => setActiveTypeFilter('ALL')}
            className={`prop-tab-btn ${activeTypeFilter === 'ALL' ? 'is-active' : ''}`}
          >
            All ({properties.length})
          </button>
          {allowedPropertyTypes.map(t => {
            const count = properties.filter(p => p.propertyType === t.value).length;
            return (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={activeTypeFilter === t.value}
                onClick={() => setActiveTypeFilter(t.value)}
                className={`prop-tab-btn ${activeTypeFilter === t.value ? 'is-active' : ''}`}
              >
                {t.value} ({count})
              </button>
            );
          })}
        </div>

        <div className="prop-filter-controls">
          <div className="prop-search-wrap">
            <Search size={14} strokeWidth={2} className="prop-search-icon" aria-hidden="true" />
            <input
              type="text"
              className="prop-control prop-search-input"
              placeholder="Search name, code, manager..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              aria-label="Search properties"
            />
          </div>

          <div className="prop-select-wrap">
            <select
              className="prop-control prop-select"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="ALL">Status: All</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="UNDER_MAINTENANCE">Under Maintenance</option>
              <option value="DRAFT">Draft</option>
              <option value="ARCHIVED">Archived</option>
            </select>
            <ChevronDown size={14} strokeWidth={2} className="prop-select-chevron" aria-hidden="true" />
          </div>

          <div className="prop-select-wrap">
            <select
              className="prop-control prop-select"
              value={cityFilter}
              onChange={e => setCityFilter(e.target.value)}
              aria-label="Filter by city"
            >
              <option value="ALL">City: All</option>
              {availableCities.map(city => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
            <ChevronDown size={14} strokeWidth={2} className="prop-select-chevron" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Cards-Only Content Area */}
      {loading ? (
        <div className="prop-state-box">
          <div className="spinner-border text-primary" role="status"></div>
          <p className="prop-state-text">Loading properties portfolio...</p>
        </div>
      ) : filteredProperties.length === 0 ? (
        <div className="prop-state-box prop-state-box--empty">
          <div className="prop-empty-icon" aria-hidden="true">
            <Building2 size={28} strokeWidth={1.6} />
          </div>
          <h2 className="prop-empty-title">No properties found</h2>
          <p className="prop-state-text">
            {hasActiveFilters
              ? 'No properties match your active filter settings.'
              : 'Click "Add Property" to create your first property.'}
          </p>
          <div className="prop-empty-actions">
            {hasActiveFilters && (
              <button
                type="button"
                className="prop-secondary-btn"
                onClick={() => {
                  setActiveTypeFilter('ALL');
                  setStatusFilter('ALL');
                  setCityFilter('ALL');
                  setSearchQuery('');
                }}
              >
                Clear Filters
              </button>
            )}
            <button type="button" onClick={handleOpenCreateModal} className="prop-add-btn">
              <Plus size={15} strokeWidth={2.2} aria-hidden="true" />
              <span>Add Property</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="prop-grid">
          {filteredProperties.map(prop => (
            <PropertyCard
              key={prop._id}
              property={prop}
              onEdit={handleOpenEditModal}
              onArchive={setSelectedPropForArchive}
            />
          ))}
        </div>
      )}

      {/* ========================================================================= */}
      {/* REDESIGNED ADD / EDIT PROPERTY MODAL (Fixed Header, Scroll Body, Footer)  */}
      {/* ========================================================================= */}
      {showModal && (
        <div
          className="pm-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pm-modal-title"
          onClick={e => {
            if (e.target === e.currentTarget && !submitting) setShowModal(false);
          }}
        >
          <div className="pm-dialog">
            {/* Fixed Header */}
            <header className="pm-header">
              <div className="pm-header-main">
                <span className="pm-header-icon" aria-hidden="true">
                  {modalMode === 'create' ? (
                    <Building2 size={18} strokeWidth={2} />
                  ) : (
                    <Pencil size={17} strokeWidth={2} />
                  )}
                </span>
                <div className="pm-header-text">
                  <h2 id="pm-modal-title" className="pm-title">
                    {modalMode === 'create' ? 'Add New Property' : `Edit Property: ${formData.name}`}
                  </h2>
                  <p className="pm-subtitle">
                    Configure hierarchy domain, address, contacts, and enabled modules
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="pm-close-btn"
                onClick={() => setShowModal(false)}
                disabled={submitting}
                aria-label="Close modal"
                title="Close"
              >
                <X size={17} strokeWidth={2} />
              </button>
            </header>

            {/* Step Navigation Tabs */}
            <nav className="pm-tabs" aria-label="Property configuration steps">
              {MODAL_TABS.map((tab, idx) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.key;
                const isCompleted = idx < activeTabIndex;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`pm-tab ${isActive ? 'is-active' : ''} ${isCompleted ? 'is-completed' : ''}`}
                    aria-current={isActive ? 'step' : undefined}
                  >
                    <Icon size={14} strokeWidth={isActive ? 2.1 : 1.85} aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            <form onSubmit={handleSubmit} className="pm-form">
              {/* Independently Scrollable Body */}
              <div className="pm-body">
                {errorMsg && (
                  <div className="pm-alert" role="alert">
                    <AlertTriangle size={15} strokeWidth={2} aria-hidden="true" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* TAB 1: BASIC DETAILS */}
                {activeTab === 'basic' && (
                  <div className="pm-grid">
                    <div className="pm-field pm-span-6">
                      <label htmlFor="prop-name" className="pm-label">
                        Property Name <span className="pm-req">*</span>
                      </label>
                      <input
                        id="prop-name"
                        type="text"
                        className="pm-input"
                        required
                        placeholder="Enter property name"
                        value={formData.name}
                        onChange={e => {
                          const nextName = e.target.value;
                          setFormData(prev => ({
                            ...prev,
                            name: nextName,
                            code: modalMode === 'create' && !codeManuallyEdited
                              ? generatePropertyCode(nextName, properties.map(p => p.code))
                              : prev.code,
                          }));
                        }}
                      />
                    </div>

                    <div className="pm-field pm-span-6">
                      <label htmlFor="prop-code" className="pm-label">
                        Property Code <span className="pm-req">*</span>
                      </label>
                      <input
                        id="prop-code"
                        type="text"
                        className="pm-input pm-input--upper pm-input--mono"
                        required
                        placeholder="e.g. SKYLINE-001 (auto-generated)"
                        value={formData.code}
                        onChange={e => {
                          const nextCode = e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
                          setCodeManuallyEdited(nextCode.trim().length > 0);
                          setFormData(prev => ({ ...prev, code: nextCode }));
                        }}
                      />
                    </div>

                    <div className="pm-field pm-span-6">
                      <label htmlFor="prop-type" className="pm-label">
                        Property Type <span className="pm-req">*</span>
                      </label>
                      <CustomSelect
                        id="prop-type"
                        value={formData.propertyType}
                        options={allowedPropertyTypes}
                        onChange={val => setFormData(prev => ({ ...prev, propertyType: val }))}
                        placeholder="Select property type"
                        ariaLabel="Property Type"
                      />
                      {allowedPropertyTypes.length === 1 && orgType && (
                        <span className="pm-hint">
                          Scoped to organisation type: <strong>{orgType}</strong>
                        </span>
                      )}
                    </div>

                    <div className="pm-field pm-span-6">
                      <label htmlFor="prop-status" className="pm-label">
                        Operational Status
                      </label>
                      <CustomSelect
                        id="prop-status"
                        value={formData.status}
                        options={PROPERTY_STATUS_OPTIONS}
                        onChange={val => setFormData(prev => ({ ...prev, status: val }))}
                        placeholder="Select operational status"
                        ariaLabel="Operational Status"
                      />
                    </div>

                    <div className="pm-field pm-span-12">
                      <label htmlFor="prop-description" className="pm-label">
                        Description
                      </label>
                      <textarea
                        id="prop-description"
                        rows={2}
                        className="pm-input pm-textarea"
                        placeholder="Brief description of the property, campus, or complex"
                        value={formData.description}
                        onChange={e => setFormData({ ...formData, description: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-6">
                      <label htmlFor="prop-logo-url" className="pm-label">
                        Logo URL
                      </label>
                      <input
                        id="prop-logo-url"
                        type="url"
                        className="pm-input"
                        placeholder="https://example.com/logo.png"
                        value={formData.logoUrl}
                        onChange={e => setFormData({ ...formData, logoUrl: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-6">
                      <label htmlFor="prop-cover-url" className="pm-label">
                        Cover Image URL
                      </label>
                      <input
                        id="prop-cover-url"
                        type="url"
                        className="pm-input"
                        placeholder="https://example.com/cover.jpg"
                        value={formData.coverImageUrl}
                        onChange={e => setFormData({ ...formData, coverImageUrl: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                {/* TAB 2: ADDRESS */}
                {activeTab === 'address' && (
                  <div className="pm-grid">
                    <div className="pm-field pm-span-6">
                      <label htmlFor="prop-addr1" className="pm-label">
                        Address Line 1 <span className="pm-req">*</span>
                      </label>
                      <input
                        id="prop-addr1"
                        type="text"
                        className="pm-input"
                        required
                        placeholder="Street, building name, road"
                        value={formData.address}
                        onChange={e => setFormData({ ...formData, address: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-6">
                      <label htmlFor="prop-addr2" className="pm-label">
                        Address Line 2
                      </label>
                      <input
                        id="prop-addr2"
                        type="text"
                        className="pm-input"
                        placeholder="Suite, floor, landmark extension"
                        value={formData.addressLine2}
                        onChange={e => setFormData({ ...formData, addressLine2: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-6">
                      <label htmlFor="prop-landmark" className="pm-label">
                        Landmark
                      </label>
                      <input
                        id="prop-landmark"
                        type="text"
                        className="pm-input"
                        placeholder="Prominent landmark nearby"
                        value={formData.landmark}
                        onChange={e => setFormData({ ...formData, landmark: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-6">
                      <label htmlFor="prop-area" className="pm-label">
                        Area / Sector
                      </label>
                      <input
                        id="prop-area"
                        type="text"
                        className="pm-input"
                        placeholder="Neighborhood or sector name"
                        value={formData.area}
                        onChange={e => setFormData({ ...formData, area: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-4">
                      <label htmlFor="prop-city" className="pm-label">
                        City <span className="pm-req">*</span>
                      </label>
                      <input
                        id="prop-city"
                        type="text"
                        className="pm-input"
                        required
                        placeholder="City"
                        value={formData.city}
                        onChange={e => setFormData({ ...formData, city: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-4">
                      <label htmlFor="prop-state" className="pm-label">
                        State <span className="pm-req">*</span>
                      </label>
                      <input
                        id="prop-state"
                        type="text"
                        className="pm-input"
                        required
                        placeholder="State"
                        value={formData.state}
                        onChange={e => setFormData({ ...formData, state: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-4">
                      <label htmlFor="prop-pin" className="pm-label">
                        PIN / Postal Code <span className="pm-req">*</span>
                      </label>
                      <input
                        id="prop-pin"
                        type="text"
                        className="pm-input"
                        required
                        placeholder="PIN Code"
                        value={formData.pincode}
                        onChange={e => setFormData({ ...formData, pincode: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-4">
                      <label htmlFor="prop-country" className="pm-label">
                        Country
                      </label>
                      <input
                        id="prop-country"
                        type="text"
                        className="pm-input"
                        value={formData.country}
                        onChange={e => setFormData({ ...formData, country: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-4">
                      <label htmlFor="prop-lat" className="pm-label">
                        Latitude
                      </label>
                      <input
                        id="prop-lat"
                        type="number"
                        step="any"
                        className="pm-input"
                        placeholder="e.g. 19.0760"
                        value={formData.latitude}
                        onChange={e => setFormData({ ...formData, latitude: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-4">
                      <label htmlFor="prop-lng" className="pm-label">
                        Longitude
                      </label>
                      <input
                        id="prop-lng"
                        type="number"
                        step="any"
                        className="pm-input"
                        placeholder="e.g. 72.8777"
                        value={formData.longitude}
                        onChange={e => setFormData({ ...formData, longitude: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                {/* TAB 3: CONTACTS */}
                {activeTab === 'contacts' && (
                  <div className="pm-grid">
                    <div className="pm-field pm-span-6">
                      <label htmlFor="prop-email" className="pm-label">
                        Property Email
                      </label>
                      <input
                        id="prop-email"
                        type="email"
                        className="pm-input"
                        placeholder="property@example.com"
                        value={formData.propertyEmail}
                        onChange={e => setFormData({ ...formData, propertyEmail: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-6">
                      <label htmlFor="prop-phone" className="pm-label">
                        Property Phone
                      </label>
                      <input
                        id="prop-phone"
                        type="tel"
                        className="pm-input"
                        placeholder="General reception phone"
                        value={formData.propertyPhone}
                        onChange={e => setFormData({ ...formData, propertyPhone: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-6">
                      <label htmlFor="prop-emergency" className="pm-label">
                        Emergency Helpline Number
                      </label>
                      <input
                        id="prop-emergency"
                        type="tel"
                        className="pm-input pm-input--danger"
                        placeholder="24/7 Gate / Security Helpline"
                        value={formData.emergencyContact}
                        onChange={e => setFormData({ ...formData, emergencyContact: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-6">
                      <label htmlFor="prop-contact-person" className="pm-label">
                        Office Contact Person
                      </label>
                      <input
                        id="prop-contact-person"
                        type="text"
                        className="pm-input"
                        placeholder="Key point of contact"
                        value={formData.officeContactPerson}
                        onChange={e => setFormData({ ...formData, officeContactPerson: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-12">
                      <label htmlFor="prop-office-hours" className="pm-label">
                        Office Working Hours
                      </label>
                      <input
                        id="prop-office-hours"
                        type="text"
                        className="pm-input"
                        placeholder="e.g. Monday - Saturday, 09:00 AM - 07:00 PM"
                        value={formData.officeWorkingHours}
                        onChange={e => setFormData({ ...formData, officeWorkingHours: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                {/* TAB 4: MANAGEMENT & SPECS */}
                {activeTab === 'management' && (
                  <div className="pm-grid">
                    <div className="pm-field pm-span-6">
                      <label htmlFor="prop-mgr-name" className="pm-label">
                        Property Manager Name
                      </label>
                      <input
                        id="prop-mgr-name"
                        type="text"
                        className="pm-input"
                        placeholder="Assigned Manager Name"
                        value={formData.managerName}
                        onChange={e => setFormData({ ...formData, managerName: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-6">
                      <label htmlFor="prop-mgr-phone" className="pm-label">
                        Manager Contact Phone
                      </label>
                      <input
                        id="prop-mgr-phone"
                        type="tel"
                        className="pm-input"
                        placeholder="Manager direct phone"
                        value={formData.managerContact}
                        onChange={e => setFormData({ ...formData, managerContact: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-4">
                      <label htmlFor="prop-fin-mgr" className="pm-label">
                        Finance Manager
                      </label>
                      <input
                        id="prop-fin-mgr"
                        type="text"
                        className="pm-input"
                        placeholder="Finance / Accounts lead"
                        value={formData.financeManager}
                        onChange={e => setFormData({ ...formData, financeManager: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-4">
                      <label htmlFor="prop-maint-mgr" className="pm-label">
                        Maintenance Manager
                      </label>
                      <input
                        id="prop-maint-mgr"
                        type="text"
                        className="pm-input"
                        placeholder="Facility / Engineering lead"
                        value={formData.maintenanceManager}
                        onChange={e => setFormData({ ...formData, maintenanceManager: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-4">
                      <label htmlFor="prop-sec-mgr" className="pm-label">
                        Security Manager
                      </label>
                      <input
                        id="prop-sec-mgr"
                        type="text"
                        className="pm-input"
                        placeholder="Security chief / supervisor"
                        value={formData.securityManager}
                        onChange={e => setFormData({ ...formData, securityManager: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-6">
                      <label htmlFor="prop-start-date" className="pm-label">
                        Operational Start Date
                      </label>
                      <input
                        id="prop-start-date"
                        type="date"
                        className="pm-input"
                        value={formData.startDate}
                        onChange={e => setFormData({ ...formData, startDate: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-6">
                      <label htmlFor="prop-op-hours" className="pm-label">
                        Campus Operating Hours
                      </label>
                      <input
                        id="prop-op-hours"
                        type="text"
                        className="pm-input"
                        placeholder="e.g. 24/7 or 06:00 - 23:00"
                        value={formData.operatingHours}
                        onChange={e => setFormData({ ...formData, operatingHours: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-4">
                      <label htmlFor="prop-land-area" className="pm-label">
                        Total Land Area (sq. ft.)
                      </label>
                      <input
                        id="prop-land-area"
                        type="number"
                        min="0"
                        className="pm-input"
                        placeholder="Total plot area"
                        value={formData.totalLandArea}
                        onChange={e => setFormData({ ...formData, totalLandArea: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-4">
                      <label htmlFor="prop-built-area" className="pm-label">
                        Total Built-Up Area (sq. ft.)
                      </label>
                      <input
                        id="prop-built-area"
                        type="number"
                        min="0"
                        className="pm-input"
                        placeholder="Constructed area"
                        value={formData.totalBuiltUpArea}
                        onChange={e => setFormData({ ...formData, totalBuiltUpArea: e.target.value })}
                      />
                    </div>

                    <div className="pm-field pm-span-4">
                      <label htmlFor="prop-common-area" className="pm-label">
                        Common Amenity Area (sq. ft.)
                      </label>
                      <input
                        id="prop-common-area"
                        type="number"
                        min="0"
                        className="pm-input"
                        placeholder="Lobbies, gardens, clubs"
                        value={formData.commonArea}
                        onChange={e => setFormData({ ...formData, commonArea: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                {/* TAB 5: MODULE SETTINGS */}
                {activeTab === 'modules' && (
                  <div>
                    <p className="pm-modules-intro">
                      Control which business operational modules are active for this property. Disabled modules will be hidden from property users and dashboards.
                    </p>
                    <div className="pm-modules-grid">
                      {MODULE_ITEMS.map(mod => {
                        const Icon = mod.icon;
                        const checked = Boolean((formData.modules as any)[mod.key]);
                        return (
                          <label
                            key={mod.key}
                            htmlFor={`pm-mod-${mod.key}`}
                            className={`pm-module-card ${checked ? 'is-enabled' : ''}`}
                          >
                            <span className="pm-module-main">
                              <span className="pm-module-icon" aria-hidden="true">
                                <Icon size={15} strokeWidth={1.9} />
                              </span>
                              <span className="pm-module-label">{mod.label}</span>
                            </span>
                            <span className="form-check form-switch mb-0">
                              <input
                                id={`pm-mod-${mod.key}`}
                                className="form-check-input"
                                type="checkbox"
                                checked={checked}
                                onChange={e =>
                                  setFormData({
                                    ...formData,
                                    modules: {
                                      ...formData.modules,
                                      [mod.key]: e.target.checked,
                                    },
                                  })
                                }
                              />
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* TAB 6: PREVIEW BEFORE CREATE / SAVE */}
                {activeTab === 'preview' && (() => {
                  const enabledModules = MODULE_ITEMS.filter(m => Boolean((formData.modules as any)[m.key]));
                  const missingBasic = !formData.name.trim() || !formData.code.trim();
                  const missingAddress = !formData.address.trim() || !formData.city.trim() || !formData.state.trim() || !formData.pincode.trim();
                  const addressLine = [
                    formData.address,
                    formData.addressLine2,
                    formData.landmark,
                    formData.area,
                  ].filter(Boolean).join(', ');
                  const cityLine = [
                    formData.city,
                    formData.state,
                    formData.pincode,
                  ].filter(Boolean).join(', ');

                  return (
                    <div className="pm-preview-wrap">
                      {(missingBasic || missingAddress) && (
                        <div className="pm-alert" role="alert">
                          <AlertTriangle size={15} strokeWidth={2} aria-hidden="true" />
                          <span>
                            Please complete required fields in{' '}
                            {missingBasic && (
                              <button
                                type="button"
                                className="pm-preview-alert-link"
                                onClick={() => setActiveTab('basic')}
                              >
                                Basic Details
                              </button>
                            )}
                            {missingBasic && missingAddress && ' and '}
                            {missingAddress && (
                              <button
                                type="button"
                                className="pm-preview-alert-link"
                                onClick={() => setActiveTab('address')}
                              >
                                Address
                              </button>
                            )}{' '}
                            before submitting.
                          </span>
                        </div>
                      )}

                      {/* Top Identity Summary */}
                      <div className="pm-preview-hero">
                        <div className="pm-preview-hero-main">
                          <div className="pm-preview-hero-title">
                            {formData.name.trim() || 'Untitled Property'}
                          </div>
                          <div className="pm-preview-badges">
                            <span className="pm-preview-code">
                              {formData.code.trim().toUpperCase() || 'NO CODE'}
                            </span>
                            <span className="pm-preview-badge pm-preview-badge--primary">
                              {formData.propertyType}
                            </span>
                            <span className="pm-preview-badge pm-preview-badge--success">
                              {formData.status.replace(/_/g, ' ')}
                            </span>
                          </div>
                          {formData.description.trim() && (
                            <p className="pm-preview-desc">{formData.description.trim()}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          className="pm-preview-edit-btn"
                          onClick={() => setActiveTab('basic')}
                        >
                          <Pencil size={12} strokeWidth={2} aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                      </div>

                      {/* 2-Column Summary Cards */}
                      <div className="pm-preview-grid">
                        <div className="pm-preview-card">
                          <div className="pm-preview-card-head">
                            <span className="pm-preview-card-title">
                              <MapPin size={14} strokeWidth={2} aria-hidden="true" />
                              <span>Location &amp; Address</span>
                            </span>
                            <button
                              type="button"
                              className="pm-preview-edit-btn"
                              onClick={() => setActiveTab('address')}
                            >
                              <Pencil size={12} strokeWidth={2} aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                          </div>
                          <div className="pm-preview-rows">
                            <div className="pm-preview-row">
                              <span className="pm-preview-key">Street</span>
                              <span className="pm-preview-val">{addressLine || '—'}</span>
                            </div>
                            <div className="pm-preview-row">
                              <span className="pm-preview-key">City / State / PIN</span>
                              <span className="pm-preview-val">{cityLine || '—'}</span>
                            </div>
                            <div className="pm-preview-row">
                              <span className="pm-preview-key">Country</span>
                              <span className="pm-preview-val">{formData.country || '—'}</span>
                            </div>
                            {(formData.latitude || formData.longitude) && (
                              <div className="pm-preview-row">
                                <span className="pm-preview-key">Coordinates</span>
                                <span className="pm-preview-val">
                                  {formData.latitude || '—'}, {formData.longitude || '—'}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="pm-preview-card">
                          <div className="pm-preview-card-head">
                            <span className="pm-preview-card-title">
                              <Phone size={14} strokeWidth={2} aria-hidden="true" />
                              <span>Contacts &amp; Office</span>
                            </span>
                            <button
                              type="button"
                              className="pm-preview-edit-btn"
                              onClick={() => setActiveTab('contacts')}
                            >
                              <Pencil size={12} strokeWidth={2} aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                          </div>
                          <div className="pm-preview-rows">
                            <div className="pm-preview-row">
                              <span className="pm-preview-key">Email</span>
                              <span className="pm-preview-val">{formData.propertyEmail || '—'}</span>
                            </div>
                            <div className="pm-preview-row">
                              <span className="pm-preview-key">Phone</span>
                              <span className="pm-preview-val">{formData.propertyPhone || '—'}</span>
                            </div>
                            <div className="pm-preview-row">
                              <span className="pm-preview-key">Emergency</span>
                              <span className="pm-preview-val">{formData.emergencyContact || '—'}</span>
                            </div>
                            <div className="pm-preview-row">
                              <span className="pm-preview-key">Office Hours</span>
                              <span className="pm-preview-val">{formData.officeWorkingHours || '—'}</span>
                            </div>
                          </div>
                        </div>

                        <div className="pm-preview-card pm-preview-card--full">
                          <div className="pm-preview-card-head">
                            <span className="pm-preview-card-title">
                              <UserCheck size={14} strokeWidth={2} aria-hidden="true" />
                              <span>Management &amp; Specifications</span>
                            </span>
                            <button
                              type="button"
                              className="pm-preview-edit-btn"
                              onClick={() => setActiveTab('management')}
                            >
                              <Pencil size={12} strokeWidth={2} aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                          </div>
                          <div className="pm-preview-specs">
                            <div className="pm-preview-row">
                              <span className="pm-preview-key">Property Manager</span>
                              <span className="pm-preview-val">
                                {formData.managerName || '—'}
                                {formData.managerContact ? ` (${formData.managerContact})` : ''}
                              </span>
                            </div>
                            <div className="pm-preview-row">
                              <span className="pm-preview-key">Finance Manager</span>
                              <span className="pm-preview-val">{formData.financeManager || '—'}</span>
                            </div>
                            <div className="pm-preview-row">
                              <span className="pm-preview-key">Maintenance</span>
                              <span className="pm-preview-val">{formData.maintenanceManager || '—'}</span>
                            </div>
                            <div className="pm-preview-row">
                              <span className="pm-preview-key">Security</span>
                              <span className="pm-preview-val">{formData.securityManager || '—'}</span>
                            </div>
                            <div className="pm-preview-row">
                              <span className="pm-preview-key">Operating Hours</span>
                              <span className="pm-preview-val">{formData.operatingHours || '—'}</span>
                            </div>
                            <div className="pm-preview-row">
                              <span className="pm-preview-key">Area (Land / Built / Common)</span>
                              <span className="pm-preview-val">
                                {formData.totalLandArea || '0'} / {formData.totalBuiltUpArea || '0'} / {formData.commonArea || '0'} sq.ft
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="pm-preview-card pm-preview-card--full">
                          <div className="pm-preview-card-head">
                            <span className="pm-preview-card-title">
                              <SlidersHorizontal size={14} strokeWidth={2} aria-hidden="true" />
                              <span>Enabled Modules ({enabledModules.length}/{MODULE_ITEMS.length})</span>
                            </span>
                            <button
                              type="button"
                              className="pm-preview-edit-btn"
                              onClick={() => setActiveTab('modules')}
                            >
                              <Pencil size={12} strokeWidth={2} aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                          </div>
                          <div className="pm-preview-modules">
                            {MODULE_ITEMS.map(mod => {
                              const enabled = Boolean((formData.modules as any)[mod.key]);
                              return (
                                <span
                                  key={mod.key}
                                  className={`pm-preview-mod-chip ${enabled ? 'is-on' : 'is-off'}`}
                                >
                                  {enabled && <Check size={11} strokeWidth={2.5} aria-hidden="true" />}
                                  <span>{mod.label.split('&')[0].trim()}</span>
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Fixed Footer */}
              <footer className="pm-footer">
                <div className="pm-footer-left">
                  {activeTabIndex > 0 && (
                    <button
                      type="button"
                      className="pm-btn pm-btn--outline"
                      onClick={() => setActiveTab(MODAL_TABS[activeTabIndex - 1].key)}
                      disabled={submitting}
                    >
                      <ArrowLeft size={14} strokeWidth={2} aria-hidden="true" />
                      <span>Previous</span>
                    </button>
                  )}
                </div>

                <div className="pm-footer-right">
                  <button
                    type="button"
                    className="pm-btn pm-btn--secondary"
                    onClick={() => setShowModal(false)}
                    disabled={submitting}
                  >
                    Cancel
                  </button>
                  {isLastTab ? (
                    <button
                      type="submit"
                      className="pm-btn pm-btn--primary"
                      disabled={submitting}
                    >
                      {submitting ? (
                        <>
                          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Check size={14} strokeWidth={2.4} aria-hidden="true" />
                          <span>{modalMode === 'create' ? 'Create Property' : 'Save Changes'}</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="pm-btn pm-btn--primary"
                      onClick={() => setActiveTab(MODAL_TABS[activeTabIndex + 1].key)}
                    >
                      <span>Next</span>
                      <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* Smooth Archive Property Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(selectedPropForArchive)}
        title="Archive Property?"
        message="Are you sure you want to archive this property?"
        itemName={selectedPropForArchive?.name}
        itemCode={selectedPropForArchive?.code}
        warningNote="Archiving freezes its buildings, floors, and active units from public booking or billing. You can reactivate it later from Settings."
        confirmText="Yes, Archive Property"
        confirmVariant="danger"
        loading={archiving}
        loadingText="Archiving..."
        onConfirm={handleArchiveProperty}
        onCancel={() => {
          if (!archiving) setSelectedPropForArchive(null);
        }}
      />

      <style jsx global>{`
        .prop-page {
          width: 100%;
          max-width: 100%;
          overflow-x: hidden;
        }

        /* Header */
        .prop-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          flex-wrap: wrap;
          padding-bottom: 14px;
          margin-bottom: 16px;
          border-bottom: 1px solid var(--pms-border);
        }

        .prop-heading-wrap { min-width: 0; }

        .prop-title-row {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          margin-bottom: 3px;
        }

        .prop-title {
          margin: 0;
          font-family: 'Poppins', sans-serif;
          font-size: clamp(1.35rem, 1.9vw, 1.65rem);
          font-weight: 700;
          letter-spacing: -0.025em;
          line-height: 1.2;
          color: var(--pms-text-main);
        }

        .prop-org-chip {
          display: inline-flex;
          align-items: center;
          padding: 3px 10px;
          border-radius: 999px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          color: var(--pms-primary);
          font-size: 0.72rem;
          font-weight: 600;
          white-space: nowrap;
        }

        .prop-subtitle {
          margin: 0;
          font-size: 0.85rem;
          color: var(--pms-text-muted);
          line-height: 1.45;
        }

        .prop-add-btn {
          height: 38px;
          padding: 0 16px;
          border-radius: 10px;
          border: 1px solid var(--pms-primary);
          background-color: var(--pms-primary);
          color: var(--pms-card-bg);
          font-size: 0.84rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          cursor: pointer;
          white-space: nowrap;
          flex-shrink: 0;
          box-shadow: 0 4px 12px -4px color-mix(in srgb, var(--pms-primary) 45%, transparent);
          transition: background-color 0.16s ease, border-color 0.16s ease, transform 0.14s ease;
        }

        .prop-add-btn:hover {
          background-color: var(--pms-primary-hover);
          border-color: var(--pms-primary-hover);
          transform: translateY(-1px);
        }

        .prop-secondary-btn {
          height: 38px;
          padding: 0 16px;
          border-radius: 10px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          color: var(--pms-secondary);
          font-size: 0.84rem;
          font-weight: 600;
          cursor: pointer;
          transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
        }

        .prop-secondary-btn:hover {
          background-color: var(--pms-bg);
          border-color: var(--pms-secondary);
          color: var(--pms-text-main);
        }

        /* Compact Filter Toolbar */
        .prop-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          padding: 12px 14px;
          margin-bottom: 18px;
          border-radius: 14px;
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          box-shadow: 0 2px 10px -4px color-mix(in srgb, var(--pms-text-main) 6%, transparent);
        }

        .prop-type-tabs {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px;
        }

        .prop-tab-btn {
          height: 34px;
          padding: 0 12px;
          border-radius: 8px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          color: var(--pms-secondary);
          font-size: 0.78rem;
          font-weight: 600;
          letter-spacing: 0.01em;
          cursor: pointer;
          white-space: nowrap;
          transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
        }

        .prop-tab-btn:hover {
          background-color: var(--pms-bg);
          border-color: var(--pms-secondary);
          color: var(--pms-text-main);
        }

        .prop-tab-btn.is-active {
          background-color: var(--pms-primary);
          border-color: var(--pms-primary);
          color: var(--pms-card-bg);
        }

        .prop-filter-controls {
          display: flex;
          align-items: center;
          gap: 8px;
          flex: 1 1 380px;
          justify-content: flex-end;
          min-width: 0;
        }

        .prop-search-wrap {
          position: relative;
          flex: 1 1 200px;
          max-width: 280px;
          min-width: 150px;
        }

        .prop-search-icon {
          position: absolute;
          left: 11px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--pms-text-muted);
          pointer-events: none;
          z-index: 2;
        }

        .prop-select-wrap {
          position: relative;
          flex: 0 0 auto;
          min-width: 120px;
        }

        .prop-select-chevron {
          position: absolute;
          right: 10px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--pms-text-muted);
          pointer-events: none;
          z-index: 2;
        }

        .prop-control {
          width: 100%;
          height: 36px;
          border-radius: 9px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          color: var(--pms-text-main);
          font-size: 0.8rem;
          outline: none;
          transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
        }

        .prop-control:focus {
          border-color: var(--pms-primary);
          background-color: var(--pms-card-bg);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--pms-primary) 12%, transparent);
        }

        .prop-search-input { padding: 0 12px 0 34px; }

        .prop-select {
          appearance: none;
          -webkit-appearance: none;
          padding: 0 30px 0 11px;
          cursor: pointer;
          font-weight: 500;
        }

        /* Responsive Property Cards Grid */
        .prop-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
          align-items: stretch;
        }

        .prop-card {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          border-radius: 14px;
          box-shadow: 0 2px 10px -4px color-mix(in srgb, var(--pms-text-main) 6%, transparent);
          display: flex;
          flex-direction: column;
          height: 100%;
          overflow: hidden;
          transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
        }

        .prop-card:hover {
          transform: translateY(-2px);
          border-color: color-mix(in srgb, var(--pms-primary) 35%, var(--pms-border));
          box-shadow: 0 10px 24px -10px color-mix(in srgb, var(--pms-text-main) 12%, transparent);
        }

        .prop-card-body {
          flex: 1 1 auto;
          padding: 16px 18px 14px;
          display: flex;
          flex-direction: column;
        }

        .prop-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin-bottom: 12px;
        }

        .prop-top-meta {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          min-width: 0;
        }

        .prop-type-badge {
          display: inline-flex;
          align-items: center;
          padding: 3px 8px;
          border-radius: 6px;
          font-size: 0.66rem;
          font-weight: 700;
          letter-spacing: 0.04em;
          line-height: 1.2;
          white-space: nowrap;
          flex-shrink: 0;
        }

        .prop-type-badge.is-residential { background-color: var(--pms-primary); color: var(--pms-card-bg); }
        .prop-type-badge.is-commercial { background-color: color-mix(in srgb, var(--pms-primary) 16%, var(--pms-card-bg)); color: var(--pms-primary-hover); }
        .prop-type-badge.is-coworking { background-color: var(--pms-success); color: var(--pms-card-bg); }
        .prop-type-badge.is-default { background-color: var(--pms-secondary); color: var(--pms-card-bg); }

        .prop-hours-chip {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 3px 7px;
          border-radius: 6px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          color: var(--pms-secondary);
          font-size: 0.64rem;
          font-weight: 600;
          line-height: 1.2;
          max-width: 112px;
        }

        .prop-hours-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

        .prop-status-badge {
          display: inline-flex;
          align-items: center;
          padding: 3px 8px;
          border-radius: 999px;
          font-size: 0.65rem;
          font-weight: 700;
          letter-spacing: 0.02em;
          line-height: 1.2;
          white-space: nowrap;
          flex-shrink: 0;
        }

        .prop-status-badge.is-active { background-color: color-mix(in srgb, var(--pms-success) 14%, var(--pms-card-bg)); color: var(--pms-success); }
        .prop-status-badge.is-warning { background-color: color-mix(in srgb, var(--pms-warning) 18%, var(--pms-card-bg)); color: var(--pms-text-main); }
        .prop-status-badge.is-draft { background-color: var(--pms-bg); color: var(--pms-secondary); }
        .prop-status-badge.is-inactive { background-color: color-mix(in srgb, var(--pms-danger) 12%, var(--pms-card-bg)); color: var(--pms-danger); }

        .prop-card-title {
          margin: 0 0 8px;
          font-family: 'Poppins', sans-serif;
          font-size: 1.05rem;
          font-weight: 600;
          line-height: 1.3;
          letter-spacing: -0.015em;
          color: var(--pms-text-main);
          overflow-wrap: break-word;
        }

        .prop-code-row {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 12px;
        }

        .prop-code-badge {
          display: inline-flex;
          align-items: center;
          padding: 2px 7px;
          border-radius: 5px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          color: var(--pms-text-main);
          font-family: monospace;
          font-size: 0.68rem;
          font-weight: 600;
          letter-spacing: 0.03em;
          line-height: 1.25;
        }

        .prop-area-text {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 0.74rem;
          font-weight: 500;
          color: var(--pms-text-muted);
          line-height: 1.2;
        }

        .prop-info-list {
          display: flex;
          flex-direction: column;
          gap: 7px;
          font-size: 0.79rem;
          line-height: 1.4;
          color: var(--pms-secondary);
        }

        .prop-info-row { display: flex; align-items: flex-start; gap: 7px; min-width: 0; }
        .prop-info-row--danger { color: var(--pms-danger); }
        .prop-info-icon { flex-shrink: 0; margin-top: 2px; }
        .prop-info-icon--primary { color: var(--pms-primary); }
        .prop-info-icon--danger { color: var(--pms-danger); }
        .prop-info-text { min-width: 0; overflow-wrap: break-word; }
        .prop-info-text strong { font-weight: 600; color: var(--pms-text-main); }
        .prop-info-row--danger .prop-info-text strong { color: var(--pms-danger); }

        .prop-card-footer {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 11px 18px;
          border-top: 1px solid var(--pms-border);
          background-color: color-mix(in srgb, var(--pms-bg) 45%, var(--pms-card-bg));
        }

        .prop-icon-actions {
          display: inline-flex;
          align-items: center;
          border: 1px solid var(--pms-border);
          border-radius: 8px;
          overflow: hidden;
          background-color: var(--pms-card-bg);
        }

        .prop-icon-btn {
          width: 32px;
          height: 30px;
          padding: 0;
          border: none;
          border-right: 1px solid var(--pms-border);
          background: transparent;
          color: var(--pms-secondary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background-color 0.14s ease, color 0.14s ease;
        }

        .prop-icon-btn:last-child { border-right: none; }
        .prop-icon-btn:hover { background-color: var(--pms-bg); color: var(--pms-text-main); }
        .prop-icon-btn.is-danger { color: var(--pms-danger); }
        .prop-icon-btn.is-danger:hover { background-color: color-mix(in srgb, var(--pms-danger) 10%, var(--pms-card-bg)); }

        .prop-tree-btn {
          height: 32px;
          padding: 0 12px;
          border-radius: 8px;
          border: 1px solid color-mix(in srgb, var(--pms-primary) 55%, var(--pms-border));
          background-color: var(--pms-card-bg);
          color: var(--pms-primary);
          font-size: 0.78rem;
          font-weight: 600;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          white-space: nowrap;
          transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
        }

        .prop-tree-btn:hover {
          background-color: var(--pms-primary);
          border-color: var(--pms-primary);
          color: var(--pms-card-bg);
        }

        /* Loading / Empty States */
        .prop-state-box {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 3.5rem 1.5rem;
          gap: 8px;
        }

        .prop-state-box--empty {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          border-radius: 14px;
        }

        .prop-empty-icon {
          width: 56px;
          height: 56px;
          border-radius: 50%;
          background-color: var(--pms-bg);
          color: var(--pms-secondary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 4px;
        }

        .prop-empty-title { margin: 0; font-size: 1rem; font-weight: 600; color: var(--pms-text-main); }
        .prop-state-text { margin: 0; font-size: 0.84rem; color: var(--pms-text-muted); }
        .prop-empty-actions { display: flex; align-items: center; gap: 8px; margin-top: 8px; flex-wrap: wrap; justify-content: center; }

        /* ========================================================
           Add / Edit Property Modal (Unified Enterprise SaaS UI)
           ======================================================== */
        .pm-backdrop {
          position: fixed;
          inset: 0;
          width: 100vw;
          height: 100vh;
          height: 100dvh;
          z-index: 1080;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: clamp(0.75rem, 2.5vw, 1.5rem);
          background-color: color-mix(in srgb, var(--pms-sidebar-bg) 68%, transparent);
          backdrop-filter: blur(6px);
          overflow: hidden;
          animation: pmFadeIn 0.16s ease-out;
        }

        .pm-dialog {
          width: 100%;
          max-width: 780px;
          max-height: calc(100dvh - 2.25rem);
          display: flex;
          flex-direction: column;
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 28px 60px -16px color-mix(in srgb, var(--pms-sidebar-bg) 40%, transparent);
          animation: pmSlideIn 0.2s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .pm-header {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 16px 22px;
          background-color: var(--pms-card-bg);
          border-bottom: 1px solid var(--pms-border);
        }

        .pm-header-main {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }

        .pm-header-icon {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          background-color: color-mix(in srgb, var(--pms-primary) 12%, var(--pms-card-bg));
          color: var(--pms-primary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .pm-header-text { min-width: 0; }

        .pm-title {
          margin: 0;
          font-family: 'Poppins', sans-serif;
          font-size: 1.05rem;
          font-weight: 600;
          line-height: 1.25;
          color: var(--pms-text-main);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .pm-subtitle {
          margin: 2px 0 0;
          font-size: 0.78rem;
          line-height: 1.35;
          color: var(--pms-text-muted);
        }

        .pm-close-btn {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          border: 1px solid transparent;
          background: transparent;
          color: var(--pms-secondary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
          transition: background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease;
        }

        .pm-close-btn:hover:not(:disabled) {
          background-color: var(--pms-bg);
          border-color: var(--pms-border);
          color: var(--pms-text-main);
        }

        /* Step Navigation Tabs */
        .pm-tabs {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 0 22px;
          background-color: var(--pms-bg);
          border-bottom: 1px solid var(--pms-border);
          overflow-x: auto;
          scrollbar-width: none;
        }

        .pm-tabs::-webkit-scrollbar { display: none; }

        .pm-tab {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 6px;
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

        .pm-tab:hover {
          color: var(--pms-text-main);
        }

        .pm-tab.is-completed {
          color: var(--pms-text-main);
        }

        .pm-tab.is-active {
          color: var(--pms-primary);
          font-weight: 600;
          border-bottom-color: var(--pms-primary);
        }

        .pm-form {
          display: flex;
          flex-direction: column;
          flex: 1 1 auto;
          min-height: 0;
          overflow: hidden;
        }

        .pm-body {
          flex: 1 1 auto;
          min-height: 0;
          overflow-y: auto;
          overscroll-behavior: contain;
          scroll-behavior: smooth;
          padding: 20px 22px 24px;
          scrollbar-width: thin;
          scrollbar-color: var(--pms-border) transparent;
        }

        .pm-body::-webkit-scrollbar { width: 5px; }
        .pm-body::-webkit-scrollbar-thumb { background-color: var(--pms-border); border-radius: 999px; }

        .pm-alert {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 12px;
          margin-bottom: 16px;
          border-radius: 9px;
          border: 1px solid color-mix(in srgb, var(--pms-danger) 28%, var(--pms-border));
          background-color: color-mix(in srgb, var(--pms-danger) 9%, var(--pms-card-bg));
          color: var(--pms-danger);
          font-size: 0.8rem;
          font-weight: 500;
        }

        .pm-grid {
          display: grid;
          grid-template-columns: repeat(12, minmax(0, 1fr));
          gap: 14px 16px;
          align-items: start;
        }

        .pm-field {
          display: flex;
          flex-direction: column;
          gap: 5px;
          min-width: 0;
        }

        .pm-span-4 { grid-column: span 4; }
        .pm-span-6 { grid-column: span 6; }
        .pm-span-12 { grid-column: span 12; }

        .pm-label {
          margin: 0;
          font-size: 0.78rem;
          font-weight: 600;
          color: var(--pms-text-main);
          line-height: 1.25;
        }

        .pm-req { color: var(--pms-danger); }

        .pm-input {
          width: 100%;
          height: 38px;
          padding: 0 12px;
          border-radius: 9px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          color: var(--pms-text-main);
          font-size: 0.83rem;
          outline: none;
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }

        .pm-input:focus {
          border-color: var(--pms-primary);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--pms-primary) 12%, transparent);
        }

        .pm-input--upper { text-transform: uppercase; }
        .pm-input--mono { font-family: monospace; }
        .pm-input--danger { color: var(--pms-danger); font-weight: 600; }

        .pm-textarea {
          height: auto;
          min-height: 70px;
          padding: 9px 12px;
          resize: vertical;
          line-height: 1.45;
        }

        .pm-select-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }

        .pm-select {
          appearance: none;
          -webkit-appearance: none;
          padding-right: 32px;
          cursor: pointer;
        }

        .pm-select-chevron {
          position: absolute;
          right: 11px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--pms-text-muted);
          pointer-events: none;
        }

        .pm-hint {
          font-size: 0.71rem;
          color: var(--pms-text-muted);
          line-height: 1.3;
        }

        .pm-hint strong { color: var(--pms-primary); }

        /* Module Settings Grid */
        .pm-modules-intro {
          margin: 0 0 14px;
          font-size: 0.8rem;
          color: var(--pms-text-muted);
          line-height: 1.5;
        }

        .pm-modules-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }

        .pm-module-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 11px 13px;
          border-radius: 10px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          cursor: pointer;
          margin: 0;
          transition: border-color 0.15s ease, background-color 0.15s ease;
        }

        .pm-module-card.is-enabled {
          background-color: var(--pms-card-bg);
          border-color: color-mix(in srgb, var(--pms-primary) 26%, var(--pms-border));
        }

        .pm-module-card:hover {
          border-color: color-mix(in srgb, var(--pms-primary) 45%, var(--pms-border));
        }

        .pm-module-main {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
        }

        .pm-module-icon {
          width: 30px;
          height: 30px;
          border-radius: 8px;
          background-color: color-mix(in srgb, var(--pms-primary) 10%, var(--pms-card-bg));
          color: var(--pms-primary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .pm-module-label {
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--pms-text-main);
          line-height: 1.3;
        }

        /* Fixed Footer */
        .pm-footer {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 12px 22px;
          background-color: var(--pms-bg);
          border-top: 1px solid var(--pms-border);
        }

        .pm-footer-left,
        .pm-footer-right {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .pm-btn {
          height: 36px;
          padding: 0 14px;
          border-radius: 9px;
          font-size: 0.81rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          cursor: pointer;
          white-space: nowrap;
          transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, opacity 0.15s ease;
        }

        .pm-btn:disabled { opacity: 0.65; cursor: not-allowed; }

        .pm-btn--outline {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          color: var(--pms-secondary);
        }

        .pm-btn--outline:hover:not(:disabled) {
          border-color: var(--pms-secondary);
          color: var(--pms-text-main);
        }

        .pm-btn--outline-primary {
          background-color: var(--pms-card-bg);
          border: 1px solid color-mix(in srgb, var(--pms-primary) 50%, var(--pms-border));
          color: var(--pms-primary);
        }

        .pm-btn--outline-primary:hover:not(:disabled) {
          background-color: color-mix(in srgb, var(--pms-primary) 8%, var(--pms-card-bg));
          border-color: var(--pms-primary);
        }

        .pm-btn--secondary {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          color: var(--pms-secondary);
        }

        .pm-btn--secondary:hover:not(:disabled) {
          border-color: var(--pms-text-main);
          color: var(--pms-text-main);
        }

        .pm-btn--primary {
          background-color: var(--pms-primary);
          border: 1px solid var(--pms-primary);
          color: var(--pms-card-bg);
          padding: 0 18px;
          box-shadow: 0 4px 12px -4px color-mix(in srgb, var(--pms-primary) 45%, transparent);
        }

        .pm-btn--primary:hover:not(:disabled) {
          background-color: var(--pms-primary-hover);
          border-color: var(--pms-primary-hover);
        }

        /* Preview Step */
        .pm-preview-wrap {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .pm-preview-alert-link {
          border: none;
          background: transparent;
          padding: 0;
          color: var(--pms-danger);
          font-weight: 700;
          text-decoration: underline;
          cursor: pointer;
        }

        .pm-preview-hero {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          padding: 14px 16px;
          border-radius: 10px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
        }

        .pm-preview-hero-main {
          min-width: 0;
          flex: 1 1 auto;
        }

        .pm-preview-hero-title {
          font-family: 'Poppins', sans-serif;
          font-size: 1rem;
          font-weight: 600;
          color: var(--pms-text-main);
          line-height: 1.3;
          margin-bottom: 6px;
        }

        .pm-preview-badges {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px;
        }

        .pm-preview-code {
          font-family: monospace;
          font-size: 0.7rem;
          font-weight: 600;
          padding: 2px 7px;
          border-radius: 6px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          color: var(--pms-text-main);
        }

        .pm-preview-badge {
          font-size: 0.66rem;
          font-weight: 600;
          padding: 2px 8px;
          border-radius: 999px;
          letter-spacing: 0.02em;
        }

        .pm-preview-badge--primary {
          background-color: color-mix(in srgb, var(--pms-primary) 12%, var(--pms-card-bg));
          color: var(--pms-primary);
        }

        .pm-preview-badge--success {
          background-color: color-mix(in srgb, var(--pms-success) 13%, var(--pms-card-bg));
          color: var(--pms-success);
        }

        .pm-preview-desc {
          margin: 8px 0 0;
          font-size: 0.78rem;
          color: var(--pms-text-muted);
          line-height: 1.45;
        }

        .pm-preview-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .pm-preview-card {
          padding: 12px 14px;
          border-radius: 10px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          display: flex;
          flex-direction: column;
          gap: 10px;
          min-width: 0;
        }

        .pm-preview-card--full {
          grid-column: 1 / -1;
        }

        .pm-preview-card-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding-bottom: 8px;
          border-bottom: 1px solid var(--pms-border);
        }

        .pm-preview-card-title {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 0.78rem;
          font-weight: 600;
          color: var(--pms-text-main);
        }

        .pm-preview-edit-btn {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 3px 8px;
          border-radius: 6px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          color: var(--pms-secondary);
          font-size: 0.7rem;
          font-weight: 600;
          cursor: pointer;
          flex-shrink: 0;
          transition: border-color 0.14s ease, color 0.14s ease, background-color 0.14s ease;
        }

        .pm-preview-edit-btn:hover {
          border-color: var(--pms-primary);
          color: var(--pms-primary);
          background-color: color-mix(in srgb, var(--pms-primary) 6%, var(--pms-card-bg));
        }

        .pm-preview-rows {
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .pm-preview-specs {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px 18px;
        }

        .pm-preview-row {
          display: flex;
          flex-direction: column;
          gap: 1px;
          min-width: 0;
        }

        .pm-preview-key {
          font-size: 0.68rem;
          font-weight: 500;
          color: var(--pms-text-muted);
        }

        .pm-preview-val {
          font-size: 0.8rem;
          font-weight: 500;
          color: var(--pms-text-main);
          word-break: break-word;
        }

        .pm-preview-modules {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }

        .pm-preview-mod-chip {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 4px 9px;
          border-radius: 999px;
          font-size: 0.71rem;
          font-weight: 500;
          border: 1px solid var(--pms-border);
        }

        .pm-preview-mod-chip.is-on {
          background-color: color-mix(in srgb, var(--pms-success) 11%, var(--pms-card-bg));
          border-color: color-mix(in srgb, var(--pms-success) 28%, var(--pms-border));
          color: var(--pms-success);
        }

        .pm-preview-mod-chip.is-off {
          background-color: var(--pms-bg);
          color: var(--pms-text-muted);
          text-decoration: line-through;
          opacity: 0.72;
        }

        @media (max-width: 767.98px) {
          .pm-preview-grid,
          .pm-preview-specs {
            grid-template-columns: 1fr;
          }
        }

        @keyframes pmFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes pmSlideIn {
          from { opacity: 0; transform: translateY(10px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        /* Responsive */
        @media (max-width: 1199.98px) {
          .prop-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .prop-filter-controls { flex: 1 1 100%; justify-content: stretch; }
          .prop-search-wrap { max-width: none; }
        }

        @media (max-width: 767.98px) {
          .prop-header { align-items: flex-start; }
          .prop-add-btn { width: 100%; }
          .prop-grid { grid-template-columns: 1fr; gap: 12px; }
          .prop-toolbar { padding: 12px; }
          .prop-filter-controls { flex-direction: column; align-items: stretch; }
          .prop-search-wrap, .prop-select-wrap { width: 100%; max-width: none; min-width: 0; flex: 1 1 auto; }
          .prop-empty-actions .prop-add-btn { width: auto; }

          .pm-header { padding: 14px 16px; }
          .pm-tabs { padding: 0 12px; }
          .pm-body { padding: 16px; }
          .pm-footer { padding: 12px 16px; flex-wrap: wrap; }
          .pm-span-4, .pm-span-6 { grid-column: span 12; }
          .pm-modules-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </section>
  );
}
