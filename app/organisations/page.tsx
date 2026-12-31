'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { ChevronDown, Search, RefreshCw, Plus } from 'lucide-react';
import { apiClient } from '../../lib/apiClient';
import { useAuth } from '../../context/AuthContext';
import { ConfirmationModal } from '../../components/common/ConfirmationModal';
import {
  OrganisationsTable,
  OrganisationStatusBadge,
  type OrganisationRowItem,
  type SubscriptionPlanSummary,
} from '../../components/organisations/OrganisationsTable';
import {
  CreateOrganisationModal,
  OrganisationSuccessModal,
  type CreateOrgFormData,
  type CreatedOrgCredentials,
} from '../../components/organisations/OrganisationModals';

type SubscriptionPlan = SubscriptionPlanSummary;
type OrganisationItem = OrganisationRowItem;

export default function OrganisationsPage() {
  const { user } = useAuth();
  const [organisations, setOrganisations] = useState<OrganisationItem[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals & form state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedOrg, setSelectedOrg] = useState<OrganisationItem | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'delete' | 'toggleStatus';
    org: OrganisationItem;
    nextStatus?: string;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showCredPassword, setShowCredPassword] = useState(true);

  // Copy feedback tracking
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Success credentials popup state
  const [createdCredentials, setCreatedCredentials] = useState<{
    orgName: string;
    orgCode: string;
    adminEmail: string;
    adminPassword: string;
    loginUrl: string;
  } | null>(null);

  const isPlatformOwner = user?.isPlatformAdmin || user?.primaryRole === 'PLATFORM_OWNER';
  const anyModalOpen = Boolean(showCreateModal || showEditModal || showViewModal || createdCredentials);

  const initialFormData = {
    name: '',
    code: '',
    type: 'RESIDENTIAL',
    primaryContactName: '',
    contactEmail: '',
    contactPhone: '',
    adminPassword: '',
    address: '',
    city: 'Hyderabad',
    state: 'Telangana',
    country: 'India',
    pincode: '',
    subscriptionPlanId: '',
    maxProperties: 5,
    maxUsers: 100,
  };

  const [formData, setFormData] = useState(initialFormData);

  // Prevent background page scroll and support Escape key while any modal is open
  useEffect(() => {
    if (!anyModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showCreateModal && !submitting) setShowCreateModal(false);
        else if (showEditModal && !submitting) setShowEditModal(false);
        else if (showViewModal) setShowViewModal(false);
        else if (createdCredentials) setCreatedCredentials(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [anyModalOpen, showCreateModal, showEditModal, showViewModal, createdCredentials, submitting]);

  // Helper to generate a strong memorable password
  const generateStrongPassword = () => {
    const specials = ['@', '#', '$', '!'];
    const randomSpecial = specials[Math.floor(Math.random() * specials.length)];
    const randomNum = Math.floor(100 + Math.random() * 900);
    const cleanPrefix = formData.name
      ? formData.name.replace(/[^a-zA-Z]/g, '').slice(0, 5)
      : 'Mirai';
    const capitalized = cleanPrefix.charAt(0).toUpperCase() + cleanPrefix.slice(1).toLowerCase();
    const generated = `${capitalized}${randomSpecial}${randomNum}!`;
    setFormData(prev => ({ ...prev, adminPassword: generated }));
  };

  // Helper to auto-suggest an organisation code
  const handleNameChange = (nameVal: string) => {
    const updated: Partial<typeof initialFormData> = { name: nameVal };
    if (!formData.code || formData.code === formData.name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 8)) {
      updated.code = nameVal.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 8);
    }
    setFormData(prev => ({ ...prev, ...updated }));
  };

  const loadData = async () => {
    if (!isPlatformOwner) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [orgRes, planRes] = await Promise.all([
        apiClient.get('/platform/organisations'),
        apiClient.get('/platform/subscriptions'),
      ]);
      if (orgRes.data?.success) {
        setOrganisations(orgRes.data.data || []);
      }
      if (planRes.data?.success) {
        setPlans(planRes.data.data || []);
        if (planRes.data.data?.length > 0 && !formData.subscriptionPlanId) {
          setFormData(prev => ({ ...prev, subscriptionPlanId: planRes.data.data[0]._id }));
        }
      }
    } catch (err) {
      console.error('Error fetching platform data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  if (!isPlatformOwner) {
    return (
      <div className="p-4 text-center">
        <div className="pms-card p-5 mx-auto" style={{ maxWidth: 600 }}>
          <div className="text-warning mb-3" style={{ fontSize: '3rem' }}>
            <i className="bi bi-shield-lock"></i>
          </div>
          <h4 className="fw-bold mb-2">Platform Owner Restricted</h4>
          <p className="text-secondary small mb-4">
            Subscriber Organisation onboarding and SaaS plan subscriptions are managed exclusively by the Platform Owner.
            Your organisation settings and profile can be viewed under <strong>Settings</strong>.
          </p>
          <div className="d-flex justify-content-center gap-2">
            <Link href="/dashboard" className="btn btn-primary btn-sm">
              <i className="bi bi-speedometer2 me-1"></i> Return to Dashboard
            </Link>
            <Link href="/properties" className="btn btn-outline-secondary btn-sm">
              <i className="bi bi-building me-1"></i> Manage Properties
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Handle Create Organisation Submit
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formData.name.trim()) {
      setFormError('Organisation name is required.');
      return;
    }
    if (!formData.code.trim()) {
      setFormError('Organisation code is required.');
      return;
    }
    if (!formData.contactEmail.trim()) {
      setFormError('Administrator email is required.');
      return;
    }
    if (!formData.adminPassword || formData.adminPassword.length < 6) {
      setFormError('Please provide a secure administrator password of at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        code: formData.code.toUpperCase().trim(),
        adminEmail: formData.contactEmail.toLowerCase().trim(),
        subscriptionPlanId: formData.subscriptionPlanId || null,
      };

      const res = await apiClient.post('/platform/organisations', payload);
      if (res.data?.success) {
        const result = res.data.data;
        const createdOrg = result?.organisation || result;
        let adminUser = result?.adminUser;

        // Auto-provision user account if remote backend hasn't been updated yet
        if (!adminUser || !adminUser._id) {
          try {
            const nameParts = (formData.primaryContactName || 'Admin').trim().split(' ');
            const regRes = await apiClient.post('/auth/register', {
              firstName: nameParts[0] || 'Admin',
              lastName: nameParts.slice(1).join(' ') || 'User',
              email: formData.contactEmail.toLowerCase().trim(),
              mobile: formData.contactPhone || '',
              password: formData.adminPassword,
              organisationId: createdOrg?._id,
              primaryRole: 'ORGANISATION_OWNER',
            });
            adminUser = regRes.data?.data?.user;
          } catch (regErr: any) {
            console.warn('Admin registration note:', regErr?.response?.data?.message || regErr.message);
          }
        }

        setCreatedCredentials({
          orgName: createdOrg?.name || formData.name,
          orgCode: createdOrg?.code || formData.code,
          adminEmail: adminUser?.email || formData.contactEmail,
          adminPassword: adminUser?.defaultPassword || formData.adminPassword,
          loginUrl: typeof window !== 'undefined' ? `${window.location.origin}/login` : 'http://localhost:3000/login',
        });

        setShowCreateModal(false);
        setFormData(initialFormData);
        loadData();
      }
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Error creating organisation. Please check fields.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Edit Organisation Submit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrg) return;
    setSubmitting(true);
    try {
      const res = await apiClient.put(`/platform/organisations/${selectedOrg._id}`, {
        name: selectedOrg.name,
        type: selectedOrg.type,
        primaryContactName: selectedOrg.primaryContactName,
        contactEmail: selectedOrg.contactEmail,
        contactPhone: selectedOrg.contactPhone,
        city: selectedOrg.city,
        state: selectedOrg.state,
        status: selectedOrg.status,
        subscriptionPlanId: selectedOrg.subscriptionPlanId?._id || selectedOrg.subscriptionPlanId || null,
        maxProperties: selectedOrg.maxProperties,
        maxUsers: selectedOrg.maxUsers,
      });
      if (res.data?.success) {
        setShowEditModal(false);
        setSelectedOrg(null);
        toast.success(`"${selectedOrg.name}" updated successfully.`);
        loadData();
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Error updating organisation');
    } finally {
      setSubmitting(false);
    }
  };

  // Open confirmation modal for Quick Toggle Status
  const handleToggleStatus = (org: OrganisationItem) => {
    const nextStatus = org.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    setConfirmAction({ type: 'toggleStatus', org, nextStatus });
  };

  // Open confirmation modal for Archive / Delete
  const handleDeleteOrg = (org: OrganisationItem) => {
    setConfirmAction({ type: 'delete', org });
  };

  // Execute confirmed action (Archive or Suspend/Activate)
  const executeConfirmedAction = async () => {
    if (!confirmAction) return;
    const { type, org, nextStatus } = confirmAction;

    setConfirmLoading(true);
    try {
      if (type === 'delete') {
        const res = await apiClient.delete(`/platform/organisations/${org._id}`);
        if (res.data?.success) {
          toast.success(`"${org.name}" has been archived.`);
          setConfirmAction(null);
          loadData();
        } else {
          toast.error(res.data?.message || 'Failed to archive organisation.');
        }
      } else if (type === 'toggleStatus' && nextStatus) {
        const res = await apiClient.put(`/platform/organisations/${org._id}`, { status: nextStatus });
        if (res.data?.success) {
          toast.success(
            nextStatus === 'ACTIVE'
              ? `"${org.name}" is now active.`
              : `"${org.name}" has been suspended.`
          );
          setConfirmAction(null);
          loadData();
        } else {
          toast.error(res.data?.message || 'Failed to update status.');
        }
      }
    } catch (err: any) {
      toast.error(
        err.response?.data?.message ||
          (type === 'delete' ? 'Failed to archive organisation.' : 'Failed to update status.')
      );
    } finally {
      setConfirmLoading(false);
    }
  };

  // Copy helper with animated key tracking
  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey(prev => (prev === key ? null : prev));
    }, 2000);
  };

  const copyAllCredentials = () => {
    if (!createdCredentials) return;
    const text = `Mirai PMS — Organisation Onboarding Credentials\n\nOrganisation : ${createdCredentials.orgName} (${createdCredentials.orgCode})\nLogin Portal : ${createdCredentials.loginUrl}\nAdmin Email  : ${createdCredentials.adminEmail}\nAdmin Password: ${createdCredentials.adminPassword}\nPrimary Role : ORGANISATION_OWNER\n\nSign in at: ${createdCredentials.loginUrl}`;
    copyToClipboard(text, 'all');
  };

  // Filtered organisations
  const filteredOrganisations = organisations.filter(org => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      org.name?.toLowerCase().includes(query) ||
      org.code?.toLowerCase().includes(query) ||
      org.contactEmail?.toLowerCase().includes(query) ||
      org.primaryContactName?.toLowerCase().includes(query) ||
      org.city?.toLowerCase().includes(query);

    const matchesType = typeFilter === 'ALL' || org.type === typeFilter;
    const matchesStatus = statusFilter === 'ALL' || org.status === statusFilter;

    return matchesSearch && matchesType && matchesStatus;
  });

  const totalActive = organisations.filter(o => o.status === 'ACTIVE').length;
  const totalSuspended = organisations.filter(o => o.status === 'SUSPENDED').length;

  const openCreateModal = () => {
    setFormData({
      ...initialFormData,
      subscriptionPlanId: plans.length > 0 ? plans[0]._id : '',
    });
    setFormError('');
    setShowPassword(false);
    generateStrongPassword();
    setShowCreateModal(true);
  };

  return (
    <div className="org-page">
      {/* Page Header */}
      <div className="org-page-header">
        <div className="org-page-heading">
          <div className="org-eyebrow-row">
            <span className="org-eyebrow-badge">Multi-Tenant SaaS</span>
            <span className="org-count-pill">{organisations.length} Onboarded</span>
          </div>
          <h1 className="org-title">Subscriber Organisations</h1>
          <p className="org-subtitle">
            Manage multi-tenant subscriber spaces, administrator credentials, SaaS tiers, and operational limits.
          </p>
        </div>

        <button type="button" onClick={openCreateModal} className="org-primary-cta">
          <Plus size={16} strokeWidth={2.2} className="org-primary-cta-icon" aria-hidden="true" />
          <span>Add New Organisation</span>
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="org-kpi-grid">
        <div className="org-kpi-card">
          <div className="org-kpi-icon org-kpi-icon--primary" aria-hidden="true">
            <i className="bi bi-building"></i>
          </div>
          <div className="org-kpi-body">
            <div className="org-kpi-label">Total Organisations</div>
            <div className="org-kpi-value">{organisations.length}</div>
          </div>
        </div>

        <div className="org-kpi-card">
          <div className="org-kpi-icon org-kpi-icon--success" aria-hidden="true">
            <i className="bi bi-check-circle-fill"></i>
          </div>
          <div className="org-kpi-body">
            <div className="org-kpi-label">Active Tenants</div>
            <div className="org-kpi-value org-kpi-value--success">{totalActive}</div>
          </div>
        </div>

        <div className="org-kpi-card">
          <div className="org-kpi-icon org-kpi-icon--warning" aria-hidden="true">
            <i className="bi bi-pause-circle-fill"></i>
          </div>
          <div className="org-kpi-body">
            <div className="org-kpi-label">Suspended Spaces</div>
            <div className="org-kpi-value org-kpi-value--warning">{totalSuspended}</div>
          </div>
        </div>

        <div className="org-kpi-card">
          <div className="org-kpi-icon org-kpi-icon--secondary" aria-hidden="true">
            <i className="bi bi-shield-check"></i>
          </div>
          <div className="org-kpi-body">
            <div className="org-kpi-label">SaaS Subscription Tiers</div>
            <div className="org-kpi-value">{plans.length} Plans</div>
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <section className="org-table-card" aria-label="Organisations directory">
        {/* Filter Bar */}
        <div className="org-filter-bar">
          <div className="org-search-wrap">
            <Search size={15} strokeWidth={1.9} className="org-search-icon" aria-hidden="true" />
            <input
              type="text"
              className="org-control org-search-input"
              placeholder="Search name, code, email, or city..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              aria-label="Search organisations"
            />
          </div>

          <div className="org-select-wrap">
            <select
              className="org-control org-filter-select"
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value)}
              aria-label="Filter by property type"
            >
              <option value="ALL">All Property Types</option>
              <option value="RESIDENTIAL">Residential Society</option>
              <option value="COMMERCIAL">Commercial Complex</option>
              <option value="COWORKING">Co-working Space</option>
              <option value="MIXED">Mixed-Use Project</option>
            </select>
            <ChevronDown size={15} strokeWidth={2} className="org-select-chevron" aria-hidden="true" />
          </div>

          <div className="org-select-wrap">
            <select
              className="org-control org-filter-select"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="TRIAL">Trial</option>
            </select>
            <ChevronDown size={15} strokeWidth={2} className="org-select-chevron" aria-hidden="true" />
          </div>

          <button
            type="button"
            onClick={loadData}
            className="org-refresh-btn"
            title="Refresh organisations list"
          >
            <RefreshCw size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>

        {/* Table Body */}
        {loading ? (
          <div className="org-state-box">
            <div className="spinner-border text-primary" role="status"></div>
            <p className="org-state-desc">Loading subscriber organisations...</p>
          </div>
        ) : filteredOrganisations.length === 0 ? (
          <div className="org-state-box">
            <div className="org-empty-icon" aria-hidden="true">
              <i className="bi bi-inbox"></i>
            </div>
            <h5 className="org-empty-title">No organisations found</h5>
            <p className="org-state-desc">
              {searchQuery || typeFilter !== 'ALL' || statusFilter !== 'ALL'
                ? 'Try adjusting your search criteria or filters.'
                : 'Click "Add New Organisation" above to onboard your first subscriber.'}
            </p>
            {(searchQuery || typeFilter !== 'ALL' || statusFilter !== 'ALL') && (
              <button
                type="button"
                className="org-btn org-btn--secondary org-btn--sm"
                onClick={() => {
                  setSearchQuery('');
                  setTypeFilter('ALL');
                  setStatusFilter('ALL');
                }}
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <OrganisationsTable
            organisations={filteredOrganisations}
            onView={org => {
              setSelectedOrg(org);
              setShowViewModal(true);
            }}
            onEdit={org => {
              setSelectedOrg({ ...org });
              setShowEditModal(true);
            }}
            onToggleStatus={handleToggleStatus}
            onDelete={handleDeleteOrg}
          />
        )}
      </section>

      {/* Fresh Minimal Success Credentials Modal */}
      <OrganisationSuccessModal
        credentials={createdCredentials}
        copiedKey={copiedKey}
        showPassword={showCredPassword}
        onTogglePassword={() => setShowCredPassword(prev => !prev)}
        onCopy={copyToClipboard}
        onCopyAll={copyAllCredentials}
        onClose={() => setCreatedCredentials(null)}
      />

      {/* Fresh Minimal Add New Organisation Modal */}
      <CreateOrganisationModal
        isOpen={showCreateModal}
        formData={formData as CreateOrgFormData}
        plans={plans}
        formError={formError}
        submitting={submitting}
        showPassword={showPassword}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateSubmit}
        onNameChange={handleNameChange}
        onFieldChange={patch => setFormData(prev => ({ ...prev, ...patch }))}
        onGeneratePassword={generateStrongPassword}
        onTogglePassword={() => setShowPassword(prev => !prev)}
      />

      {/* ========================================================================= */}
      {/* EDIT ORGANISATION MODAL                                                   */}
      {/* ========================================================================= */}
      {showEditModal && selectedOrg && (
        <div
          className="org-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="org-edit-title"
          onClick={e => {
            if (e.target === e.currentTarget && !submitting) setShowEditModal(false);
          }}
        >
          <div className="org-modal-dialog">
            <div className="org-modal-header">
              <div className="org-modal-header-text">
                <h5 id="org-edit-title" className="org-modal-title">
                  Edit Organisation: {selectedOrg.name}
                </h5>
                <p className="org-modal-subtitle">
                  Update organisation profile, contact details, status, and subscription tier
                </p>
              </div>
              <button
                type="button"
                className="org-modal-close"
                onClick={() => setShowEditModal(false)}
                disabled={submitting}
                aria-label="Close modal"
                title="Close"
              >
                <i className="bi bi-x-lg" aria-hidden="true"></i>
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="org-modal-form">
              <div className="org-modal-body">
                <div className="org-form-grid">
                  <div className="org-field org-field--span-8">
                    <label htmlFor="edit-org-name" className="org-field-label">Organisation Name</label>
                    <input
                      id="edit-org-name"
                      type="text"
                      className="org-input"
                      required
                      value={selectedOrg.name}
                      onChange={e => setSelectedOrg({ ...selectedOrg, name: e.target.value })}
                    />
                  </div>
                  <div className="org-field org-field--span-4">
                    <label htmlFor="edit-org-code" className="org-field-label">Code (Read Only)</label>
                    <input
                      id="edit-org-code"
                      type="text"
                      className="org-input org-input--mono org-input--disabled"
                      disabled
                      value={selectedOrg.code}
                    />
                  </div>
                  <div className="org-field org-field--span-4">
                    <label htmlFor="edit-org-type" className="org-field-label">Property Type</label>
                    <select
                      id="edit-org-type"
                      className="org-input"
                      value={selectedOrg.type}
                      onChange={e => setSelectedOrg({ ...selectedOrg, type: e.target.value })}
                    >
                      <option value="RESIDENTIAL">Residential</option>
                      <option value="COMMERCIAL">Commercial</option>
                      <option value="COWORKING">Co-working</option>
                      <option value="MIXED">Mixed Use</option>
                    </select>
                  </div>
                  <div className="org-field org-field--span-4">
                    <label htmlFor="edit-org-status" className="org-field-label">Status</label>
                    <select
                      id="edit-org-status"
                      className="org-input"
                      value={selectedOrg.status}
                      onChange={e => setSelectedOrg({ ...selectedOrg, status: e.target.value })}
                    >
                      <option value="ACTIVE">Active</option>
                      <option value="SUSPENDED">Suspended</option>
                      <option value="TRIAL">Trial</option>
                    </select>
                  </div>
                  <div className="org-field org-field--span-4">
                    <label htmlFor="edit-org-plan" className="org-field-label">Subscription Plan</label>
                    <select
                      id="edit-org-plan"
                      className="org-input"
                      value={selectedOrg.subscriptionPlanId?._id || selectedOrg.subscriptionPlanId || ''}
                      onChange={e => setSelectedOrg({ ...selectedOrg, subscriptionPlanId: e.target.value })}
                    >
                      <option value="">Standard Plan</option>
                      {plans.map(p => (
                        <option key={p._id} value={p._id}>
                          {p.planName} {p.monthlyPrice ? `(₹${p.monthlyPrice}/mo)` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="org-field org-field--span-6">
                    <label htmlFor="edit-org-contact" className="org-field-label">Primary Contact Person</label>
                    <input
                      id="edit-org-contact"
                      type="text"
                      className="org-input"
                      required
                      value={selectedOrg.primaryContactName}
                      onChange={e => setSelectedOrg({ ...selectedOrg, primaryContactName: e.target.value })}
                    />
                  </div>
                  <div className="org-field org-field--span-6">
                    <label htmlFor="edit-org-email" className="org-field-label">Contact Email</label>
                    <input
                      id="edit-org-email"
                      type="email"
                      className="org-input"
                      required
                      value={selectedOrg.contactEmail}
                      onChange={e => setSelectedOrg({ ...selectedOrg, contactEmail: e.target.value })}
                    />
                  </div>
                  <div className="org-field org-field--span-6">
                    <label htmlFor="edit-org-phone" className="org-field-label">Contact Phone</label>
                    <input
                      id="edit-org-phone"
                      type="text"
                      className="org-input"
                      value={selectedOrg.contactPhone || ''}
                      onChange={e => setSelectedOrg({ ...selectedOrg, contactPhone: e.target.value })}
                    />
                  </div>
                  <div className="org-field org-field--span-3">
                    <label htmlFor="edit-org-city" className="org-field-label">City</label>
                    <input
                      id="edit-org-city"
                      type="text"
                      className="org-input"
                      value={selectedOrg.city || ''}
                      onChange={e => setSelectedOrg({ ...selectedOrg, city: e.target.value })}
                    />
                  </div>
                  <div className="org-field org-field--span-3">
                    <label htmlFor="edit-org-state" className="org-field-label">State</label>
                    <input
                      id="edit-org-state"
                      type="text"
                      className="org-input"
                      value={selectedOrg.state || ''}
                      onChange={e => setSelectedOrg({ ...selectedOrg, state: e.target.value })}
                    />
                  </div>
                  <div className="org-field org-field--span-6">
                    <label htmlFor="edit-org-max-props" className="org-field-label">Max Properties</label>
                    <input
                      id="edit-org-max-props"
                      type="number"
                      className="org-input"
                      value={selectedOrg.maxProperties || 5}
                      onChange={e => setSelectedOrg({ ...selectedOrg, maxProperties: Number(e.target.value) })}
                    />
                  </div>
                  <div className="org-field org-field--span-6">
                    <label htmlFor="edit-org-max-users" className="org-field-label">Max Users</label>
                    <input
                      id="edit-org-max-users"
                      type="number"
                      className="org-input"
                      value={selectedOrg.maxUsers || 100}
                      onChange={e => setSelectedOrg({ ...selectedOrg, maxUsers: Number(e.target.value) })}
                    />
                  </div>
                </div>
              </div>

              <div className="org-modal-footer">
                <button
                  type="button"
                  className="org-btn org-btn--secondary"
                  onClick={() => setShowEditModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="org-btn org-btn--primary"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW ORGANISATION DETAILS MODAL                                           */}
      {/* ========================================================================= */}
      {showViewModal && selectedOrg && (
        <div
          className="org-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="org-view-title"
          onClick={e => {
            if (e.target === e.currentTarget) setShowViewModal(false);
          }}
        >
          <div className="org-modal-dialog org-modal-dialog--sm">
            <div className="org-modal-header">
              <div className="org-modal-header-text">
                <h5 id="org-view-title" className="org-modal-title">{selectedOrg.name}</h5>
                <p className="org-modal-subtitle">Organisation Profile &amp; Configuration</p>
              </div>
              <button
                type="button"
                className="org-modal-close"
                onClick={() => setShowViewModal(false)}
                aria-label="Close modal"
                title="Close"
              >
                <i className="bi bi-x-lg" aria-hidden="true"></i>
              </button>
            </div>

            <div className="org-modal-body">
              <div className="org-view-head">
                <div
                  className={`org-entity-avatar org-entity-avatar--lg ${selectedOrg.status === 'ACTIVE' ? 'is-active' : 'is-inactive'}`}
                  aria-hidden="true"
                >
                  {selectedOrg.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="org-entity-meta">
                  <div className="org-view-name">{selectedOrg.name}</div>
                  <div className="org-view-badges">
                    <span className="org-code-badge">CODE: {selectedOrg.code}</span>
                    <span className="org-type-badge">{selectedOrg.type}</span>
                    <OrganisationStatusBadge status={selectedOrg.status} />
                  </div>
                </div>
              </div>

              <div className="org-view-grid">
                <div>
                  <div className="org-view-label">Primary Contact</div>
                  <div className="org-view-value">{selectedOrg.primaryContactName}</div>
                </div>
                <div>
                  <div className="org-view-label">Contact Email</div>
                  <div className="org-view-value text-break">{selectedOrg.contactEmail}</div>
                </div>
                <div>
                  <div className="org-view-label">Phone</div>
                  <div className="org-view-value">{selectedOrg.contactPhone || '—'}</div>
                </div>
                <div>
                  <div className="org-view-label">Location</div>
                  <div className="org-view-value">
                    {selectedOrg.city || 'Hyderabad'}, {selectedOrg.state || 'Telangana'}
                  </div>
                </div>
                <div>
                  <div className="org-view-label">Subscription Plan</div>
                  <div className="org-view-value org-view-value--primary">
                    {selectedOrg.subscriptionPlanId?.planName || 'Standard'}
                  </div>
                </div>
                <div>
                  <div className="org-view-label">Limits</div>
                  <div className="org-view-value">
                    {selectedOrg.maxProperties || 5} Props &bull; {selectedOrg.maxUsers || 100} Users
                  </div>
                </div>
              </div>
            </div>

            <div className="org-modal-footer">
              <button
                type="button"
                className="org-btn org-btn--secondary"
                onClick={() => setShowViewModal(false)}
              >
                Close
              </button>
              <button
                type="button"
                className="org-btn org-btn--primary"
                onClick={() => {
                  setShowViewModal(false);
                  setShowEditModal(true);
                }}
              >
                Edit Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Smooth Confirmation Modal for Archive / Suspend / Activate */}
      <ConfirmationModal
        isOpen={Boolean(confirmAction)}
        title={
          confirmAction?.type === 'delete'
            ? 'Archive Organisation?'
            : confirmAction?.nextStatus === 'SUSPENDED'
              ? 'Suspend Organisation?'
              : 'Activate Organisation?'
        }
        message={
          confirmAction?.type === 'delete'
            ? 'Are you sure you want to archive this organisation?'
            : confirmAction?.nextStatus === 'SUSPENDED'
              ? 'Are you sure you want to temporarily suspend access for this organisation?'
              : 'Are you sure you want to restore full access for this organisation?'
        }
        itemName={confirmAction?.org.name}
        itemCode={confirmAction?.org.code}
        warningNote={
          confirmAction?.type === 'delete'
            ? 'All associated properties and tenant user accounts will be suspended immediately.'
            : confirmAction?.nextStatus === 'SUSPENDED'
              ? 'Users in this organisation will not be able to sign in until reactivated.'
              : undefined
        }
        confirmText={
          confirmAction?.type === 'delete'
            ? 'Yes, Archive'
            : confirmAction?.nextStatus === 'SUSPENDED'
              ? 'Yes, Suspend'
              : 'Yes, Activate'
        }
        confirmVariant={
          confirmAction?.type === 'delete'
            ? 'danger'
            : confirmAction?.nextStatus === 'SUSPENDED'
              ? 'warning'
              : 'success'
        }
        loading={confirmLoading}
        loadingText={
          confirmAction?.type === 'delete'
            ? 'Archiving...'
            : confirmAction?.nextStatus === 'SUSPENDED'
              ? 'Suspending...'
              : 'Activating...'
        }
        onConfirm={executeConfirmedAction}
        onCancel={() => {
          if (!confirmLoading) setConfirmAction(null);
        }}
      />

      <style jsx>{`
        .org-page {
          width: 100%;
          max-width: 100%;
          overflow-x: hidden;
        }

        /* Header */
        .org-page-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          flex-wrap: wrap;
          padding-bottom: 1.25rem;
          margin-bottom: 1.25rem;
          border-bottom: 1px solid var(--pms-border);
        }

        .org-page-heading {
          min-width: 0;
        }

        .org-eyebrow-row {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin-bottom: 0.5rem;
        }

        .org-eyebrow-badge {
          display: inline-flex;
          align-items: center;
          padding: 0.25rem 0.6rem;
          border-radius: 6px;
          background-color: color-mix(in srgb, var(--pms-primary) 10%, var(--pms-card-bg));
          color: var(--pms-primary);
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.05em;
          text-transform: uppercase;
        }

        .org-count-pill {
          display: inline-flex;
          align-items: center;
          padding: 0.22rem 0.65rem;
          border-radius: 999px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          color: var(--pms-secondary);
          font-size: 0.72rem;
          font-weight: 500;
        }

        .org-title {
          margin: 0 0 0.25rem;
          font-family: 'Poppins', sans-serif;
          font-size: clamp(1.35rem, 2vw, 1.7rem);
          font-weight: 700;
          letter-spacing: -0.025em;
          line-height: 1.2;
          color: var(--pms-text-main);
        }

        .org-subtitle {
          margin: 0;
          font-size: 0.875rem;
          color: var(--pms-text-muted);
          line-height: 1.5;
        }

        .org-primary-cta {
          height: 42px;
          padding: 0 18px;
          border-radius: 11px;
          border: none;
          background-color: var(--pms-sidebar-bg);
          color: var(--pms-card-bg);
          font-size: 0.875rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          white-space: nowrap;
          box-shadow: 0 6px 16px -6px color-mix(in srgb, var(--pms-sidebar-bg) 45%, transparent);
          transition: opacity 0.16s ease, transform 0.16s ease;
        }

        .org-primary-cta:hover {
          opacity: 0.92;
          transform: translateY(-1px);
        }

        :global(.org-primary-cta-icon) {
          color: var(--pms-card-bg);
          flex-shrink: 0;
        }

        /* KPI Grid */
        .org-kpi-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 1rem;
          margin-bottom: 1.25rem;
        }

        .org-kpi-card {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 16px 18px;
          min-height: 82px;
          border-radius: 14px;
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          box-shadow: 0 2px 10px -4px color-mix(in srgb, var(--pms-text-main) 6%, transparent);
        }

        .org-kpi-icon {
          width: 46px;
          height: 46px;
          border-radius: 12px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 1.3rem;
          flex-shrink: 0;
        }

        .org-kpi-icon--primary {
          background-color: color-mix(in srgb, var(--pms-primary) 12%, var(--pms-card-bg));
          color: var(--pms-primary);
        }

        .org-kpi-icon--success {
          background-color: color-mix(in srgb, var(--pms-success) 12%, var(--pms-card-bg));
          color: var(--pms-success);
        }

        .org-kpi-icon--warning {
          background-color: color-mix(in srgb, var(--pms-warning) 16%, var(--pms-card-bg));
          color: var(--pms-warning);
        }

        .org-kpi-icon--secondary {
          background-color: color-mix(in srgb, var(--pms-secondary) 12%, var(--pms-card-bg));
          color: var(--pms-secondary);
        }

        .org-kpi-body {
          min-width: 0;
        }

        .org-kpi-label {
          font-size: 0.78rem;
          font-weight: 500;
          color: var(--pms-text-muted);
          line-height: 1.3;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .org-kpi-value {
          font-family: 'Poppins', sans-serif;
          font-size: 1.4rem;
          font-weight: 700;
          line-height: 1.25;
          letter-spacing: -0.02em;
          color: var(--pms-text-main);
          margin-top: 2px;
        }

        .org-kpi-value--success {
          color: var(--pms-success);
        }

        .org-kpi-value--warning {
          color: var(--pms-warning);
        }

        /* Main Table Card */
        .org-table-card {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          border-radius: 16px;
          box-shadow: 0 6px 24px -10px color-mix(in srgb, var(--pms-text-main) 8%, transparent);
          overflow: hidden;
        }

        .org-filter-bar {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 190px 150px 116px;
          gap: 10px;
          align-items: center;
          padding: 16px 18px;
          border-bottom: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
        }

        .org-search-wrap {
          position: relative;
          min-width: 0;
        }

        :global(.org-search-icon) {
          position: absolute;
          left: 13px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--pms-text-muted);
          pointer-events: none;
          z-index: 2;
        }

        .org-select-wrap {
          position: relative;
          display: flex;
          align-items: center;
          min-width: 0;
        }

        :global(.org-select-chevron) {
          position: absolute;
          right: 11px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--pms-text-muted);
          pointer-events: none;
          z-index: 2;
        }

        .org-control {
          width: 100%;
          height: 40px;
          border-radius: 10px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          color: var(--pms-text-main);
          font-size: 0.84rem;
          padding: 0 12px;
          outline: none;
          transition: border-color 0.16s ease, box-shadow 0.16s ease, background-color 0.16s ease;
        }

        .org-control:focus {
          border-color: var(--pms-primary);
          background-color: var(--pms-card-bg);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--pms-primary) 12%, transparent);
        }

        .org-search-input {
          padding-left: 38px;
        }

        .org-filter-select {
          appearance: none;
          -webkit-appearance: none;
          cursor: pointer;
          padding-right: 32px;
        }

        .org-refresh-btn {
          height: 40px;
          padding: 0 14px;
          border-radius: 10px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          color: var(--pms-text-main);
          font-size: 0.84rem;
          font-weight: 500;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          cursor: pointer;
          white-space: nowrap;
          transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
        }

        .org-refresh-btn:hover {
          background-color: var(--pms-bg);
          border-color: var(--pms-secondary);
          color: var(--pms-primary);
        }

        /* Empty / Loading States */
        .org-state-box {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 3rem 1.5rem;
          gap: 0.5rem;
        }

        .org-empty-icon {
          width: 56px;
          height: 56px;
          border-radius: 50%;
          background-color: var(--pms-bg);
          color: var(--pms-secondary);
          font-size: 1.5rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 0.25rem;
        }

        .org-empty-title {
          margin: 0;
          font-size: 1rem;
          font-weight: 600;
          color: var(--pms-text-main);
        }

        .org-state-desc {
          margin: 0;
          font-size: 0.84rem;
          color: var(--pms-text-muted);
        }

        /* ========================================================
           Modals (Fixed Header + Scrollable Body + Fixed Footer)
           ======================================================== */
        .org-modal-backdrop {
          position: fixed;
          inset: 0;
          width: 100vw;
          height: 100vh;
          height: 100dvh;
          background-color: color-mix(in srgb, var(--pms-sidebar-bg) 70%, transparent);
          backdrop-filter: blur(6px);
          z-index: 1080;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: clamp(0.75rem, 2.5vw, 1.5rem);
          overflow: hidden;
          animation: orgFadeIn 0.16s ease-out;
        }

        .org-modal-dialog {
          width: 100%;
          max-width: 760px;
          max-height: calc(100dvh - 2.5rem);
          background-color: var(--pms-card-bg);
          border-radius: 18px;
          border: 1px solid var(--pms-border);
          box-shadow: 0 28px 60px -16px color-mix(in srgb, var(--pms-sidebar-bg) 42%, transparent);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          animation: orgModalIn 0.2s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .org-modal-dialog--sm {
          max-width: 560px;
        }

        .org-modal-header {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          padding: 18px 24px;
          background-color: var(--pms-sidebar-bg);
          border-bottom: 1px solid color-mix(in srgb, var(--pms-card-bg) 10%, transparent);
        }

        .org-modal-header-text {
          min-width: 0;
        }

        .org-modal-title {
          margin: 0;
          font-family: 'Poppins', sans-serif;
          font-size: 1.08rem;
          font-weight: 600;
          line-height: 1.3;
          color: var(--pms-card-bg);
        }

        .org-modal-subtitle {
          margin: 3px 0 0;
          font-size: 0.78rem;
          line-height: 1.4;
          color: color-mix(in srgb, var(--pms-card-bg) 64%, transparent);
        }

        .org-modal-close {
          width: 34px;
          height: 34px;
          border-radius: 9px;
          border: 1px solid color-mix(in srgb, var(--pms-card-bg) 14%, transparent);
          background: transparent;
          color: color-mix(in srgb, var(--pms-card-bg) 78%, transparent);
          font-size: 0.9rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
          transition: background-color 0.15s ease, color 0.15s ease;
        }

        .org-modal-close:hover:not(:disabled) {
          background-color: color-mix(in srgb, var(--pms-card-bg) 12%, transparent);
          color: var(--pms-card-bg);
        }

        .org-modal-form {
          display: flex;
          flex-direction: column;
          flex: 1 1 auto;
          min-height: 0;
          overflow: hidden;
        }

        .org-modal-body {
          flex: 1 1 auto;
          min-height: 0;
          overflow-y: auto;
          overscroll-behavior: contain;
          padding: 22px 24px 24px;
          scroll-behavior: smooth;
          scrollbar-width: thin;
          scrollbar-color: var(--pms-border) transparent;
        }

        .org-modal-body::-webkit-scrollbar {
          width: 6px;
        }

        .org-modal-body::-webkit-scrollbar-thumb {
          background-color: var(--pms-border);
          border-radius: 999px;
        }

        .org-modal-footer {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 10px;
          padding: 14px 24px;
          background-color: var(--pms-bg);
          border-top: 1px solid var(--pms-border);
        }

        /* Form Sections */
        .org-form-alert {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 12px;
          margin-bottom: 18px;
          border-radius: 10px;
          border: 1px solid color-mix(in srgb, var(--pms-danger) 30%, var(--pms-border));
          background-color: color-mix(in srgb, var(--pms-danger) 10%, var(--pms-card-bg));
          color: var(--pms-danger);
          font-size: 0.82rem;
          font-weight: 500;
        }

        .org-form-section {
          margin: 0;
        }

        .org-section-title {
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 0 0 14px;
          font-size: 0.92rem;
          font-weight: 600;
          color: var(--pms-text-main);
        }

        .org-section-icon {
          width: 28px;
          height: 28px;
          border-radius: 8px;
          background-color: color-mix(in srgb, var(--pms-primary) 12%, var(--pms-card-bg));
          color: var(--pms-primary);
          font-size: 0.88rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .org-section-divider {
          border: none;
          border-top: 1px solid var(--pms-border);
          margin: 20px 0;
          opacity: 1;
        }

        .org-form-grid {
          display: grid;
          grid-template-columns: repeat(12, minmax(0, 1fr));
          gap: 14px 16px;
          align-items: start;
        }

        .org-field {
          display: flex;
          flex-direction: column;
          gap: 6px;
          min-width: 0;
        }

        .org-field--span-3 { grid-column: span 3; }
        .org-field--span-4 { grid-column: span 4; }
        .org-field--span-6 { grid-column: span 6; }
        .org-field--span-8 { grid-column: span 8; }

        .org-label-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          min-height: 18px;
        }

        .org-field-label {
          font-size: 0.78rem;
          font-weight: 600;
          color: var(--pms-secondary);
          line-height: 1.25;
          margin: 0;
        }

        .org-generate-btn {
          background: transparent;
          border: none;
          padding: 0;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 0.74rem;
          font-weight: 600;
          color: var(--pms-primary);
          cursor: pointer;
          white-space: nowrap;
        }

        .org-generate-btn:hover {
          color: var(--pms-primary-hover);
        }

        .org-input {
          width: 100%;
          height: 40px;
          padding: 0 12px;
          border-radius: 9px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          color: var(--pms-text-main);
          font-size: 0.85rem;
          outline: none;
          transition: border-color 0.16s ease, box-shadow 0.16s ease;
        }

        .org-input:focus {
          border-color: var(--pms-primary);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--pms-primary) 12%, transparent);
        }

        .org-input--mono {
          font-family: monospace;
        }

        .org-input--disabled {
          background-color: var(--pms-bg);
          color: var(--pms-secondary);
          cursor: not-allowed;
        }

        .org-input--has-action {
          padding-right: 40px;
        }

        .org-password-wrap {
          position: relative;
        }

        .org-password-toggle {
          position: absolute;
          right: 8px;
          top: 50%;
          transform: translateY(-50%);
          width: 28px;
          height: 28px;
          border: none;
          background: transparent;
          color: var(--pms-secondary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }

        .org-password-toggle:hover {
          color: var(--pms-text-main);
        }

        .org-field-hint {
          font-size: 0.71rem;
          color: var(--pms-text-muted);
          line-height: 1.35;
        }

        /* Shared Modal Buttons */
        .org-btn {
          height: 40px;
          padding: 0 18px;
          border-radius: 10px;
          font-size: 0.85rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          cursor: pointer;
          white-space: nowrap;
          transition: opacity 0.15s ease, background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
        }

        .org-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .org-btn--sm {
          height: 30px;
          padding: 0 11px;
          font-size: 0.74rem;
          border-radius: 8px;
        }

        .org-btn--primary {
          background-color: var(--pms-primary);
          border: 1px solid var(--pms-primary);
          color: var(--pms-card-bg);
        }

        .org-btn--primary:hover:not(:disabled) {
          background-color: var(--pms-primary-hover);
          border-color: var(--pms-primary-hover);
        }

        .org-btn--dark {
          background-color: var(--pms-sidebar-bg);
          border: 1px solid var(--pms-sidebar-bg);
          color: var(--pms-card-bg);
        }

        .org-btn--secondary {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          color: var(--pms-secondary);
        }

        .org-btn--secondary:hover:not(:disabled) {
          background-color: var(--pms-bg);
          border-color: var(--pms-secondary);
          color: var(--pms-text-main);
        }

        .org-btn--success {
          background-color: var(--pms-success);
          border: 1px solid var(--pms-success);
          color: var(--pms-card-bg);
        }

        .org-btn--outline-success {
          background-color: var(--pms-card-bg);
          border: 1px solid color-mix(in srgb, var(--pms-success) 55%, var(--pms-border));
          color: var(--pms-success);
        }

        /* View Modal */
        .org-view-head {
          display: flex;
          align-items: center;
          gap: 14px;
          padding-bottom: 18px;
          margin-bottom: 18px;
          border-bottom: 1px solid var(--pms-border);
        }

        .org-view-name {
          font-family: 'Poppins', sans-serif;
          font-size: 1.05rem;
          font-weight: 600;
          color: var(--pms-text-main);
          line-height: 1.25;
        }

        .org-view-badges {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px;
          margin-top: 2px;
        }

        .org-view-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }

        .org-view-label {
          font-size: 0.74rem;
          font-weight: 600;
          color: var(--pms-text-muted);
          margin-bottom: 3px;
        }

        .org-view-value {
          font-size: 0.88rem;
          font-weight: 600;
          color: var(--pms-text-main);
        }

        .org-view-value--primary {
          color: var(--pms-primary);
        }

        /* Success Credentials Modal */
        .org-success-bar {
          height: 5px;
          flex-shrink: 0;
          background: linear-gradient(90deg, var(--pms-success) 0%, var(--pms-primary) 100%);
        }

        .org-success-body {
          text-align: center;
        }

        .org-success-icon {
          width: 60px;
          height: 60px;
          border-radius: 50%;
          margin: 0 auto 12px;
          background-color: var(--pms-success);
          color: var(--pms-card-bg);
          font-size: 2rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 0 0 8px color-mix(in srgb, var(--pms-success) 14%, transparent);
        }

        .org-success-pill {
          display: inline-block;
          padding: 4px 12px;
          border-radius: 999px;
          background-color: color-mix(in srgb, var(--pms-success) 12%, var(--pms-card-bg));
          color: var(--pms-success);
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.05em;
          margin-bottom: 10px;
        }

        .org-success-title {
          margin: 0 0 6px;
          font-family: 'Poppins', sans-serif;
          font-size: 1.3rem;
          font-weight: 700;
          color: var(--pms-text-main);
        }

        .org-success-subtitle {
          margin: 0 0 18px;
          font-size: 0.84rem;
          color: var(--pms-text-muted);
        }

        .org-cred-summary {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 12px 14px;
          border-radius: 12px;
          background-color: var(--pms-bg);
          border: 1px solid var(--pms-border);
          margin-bottom: 12px;
          text-align: left;
        }

        .org-cred-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-bottom: 14px;
          text-align: left;
        }

        .org-cred-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 11px 13px;
          border-radius: 11px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
        }

        .org-cred-item--success {
          background-color: color-mix(in srgb, var(--pms-success) 7%, var(--pms-card-bg));
          border-color: color-mix(in srgb, var(--pms-success) 28%, var(--pms-border));
        }

        .org-cred-left {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
        }

        .org-cred-icon {
          width: 34px;
          height: 34px;
          border-radius: 8px;
          background-color: color-mix(in srgb, var(--pms-primary) 10%, var(--pms-card-bg));
          color: var(--pms-primary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .org-cred-icon--success {
          background-color: color-mix(in srgb, var(--pms-success) 16%, var(--pms-card-bg));
          color: var(--pms-success);
        }

        .org-cred-meta {
          min-width: 0;
        }

        .org-cred-label {
          font-size: 0.68rem;
          font-weight: 600;
          color: var(--pms-text-muted);
          letter-spacing: 0.04em;
        }

        .org-cred-link {
          display: block;
          font-size: 0.84rem;
          font-weight: 600;
          color: var(--pms-primary);
          text-decoration: none;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .org-cred-value {
          font-family: monospace;
          font-size: 0.84rem;
          font-weight: 600;
          color: var(--pms-text-main);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .org-cred-value--success {
          color: var(--pms-success);
        }

        .org-cred-password-row {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .org-inline-icon-btn {
          border: none;
          background: transparent;
          padding: 0;
          color: var(--pms-secondary);
          cursor: pointer;
          display: inline-flex;
          align-items: center;
        }

        .org-info-note {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          padding: 11px 13px;
          border-radius: 10px;
          border: 1px solid color-mix(in srgb, var(--pms-primary) 24%, var(--pms-border));
          background-color: color-mix(in srgb, var(--pms-primary) 7%, var(--pms-card-bg));
          color: var(--pms-primary-hover);
          font-size: 0.78rem;
          line-height: 1.45;
          text-align: left;
        }

        @keyframes orgFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes orgModalIn {
          from {
            opacity: 0;
            transform: translateY(10px) scale(0.985);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        /* Responsive Breakpoints */
        @media (max-width: 1199.98px) {
          .org-kpi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .org-filter-bar {
            grid-template-columns: minmax(0, 1fr) 170px 135px 104px;
          }
        }

        @media (max-width: 991.98px) {
          .org-filter-bar {
            grid-template-columns: 1fr 1fr;
          }

          .org-search-wrap {
            grid-column: span 2;
          }
        }

        @media (max-width: 767.98px) {
          .org-page-header {
            align-items: flex-start;
          }

          .org-primary-cta {
            width: 100%;
            justify-content: center;
          }

          .org-kpi-grid {
            grid-template-columns: 1fr;
            gap: 0.75rem;
          }

          .org-filter-bar {
            grid-template-columns: 1fr;
            padding: 14px;
          }

          .org-search-wrap {
            grid-column: span 1;
          }

          .org-modal-header {
            padding: 15px 18px;
          }

          .org-modal-body {
            padding: 18px;
          }

          .org-modal-footer {
            padding: 12px 18px;
            flex-wrap: wrap;
          }

          .org-field--span-3,
          .org-field--span-4,
          .org-field--span-6,
          .org-field--span-8 {
            grid-column: span 12;
          }

          .org-view-grid {
            grid-template-columns: 1fr;
          }

          .org-btn {
            flex: 1 1 auto;
          }
        }

        .org-entity-cell {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 0;
        }

        .org-entity-avatar {
          width: 38px;
          height: 38px;
          border-radius: 10px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 0.85rem;
          font-weight: 700;
          color: var(--pms-card-bg);
          flex-shrink: 0;
        }

        .org-entity-avatar--lg {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          font-size: 1.05rem;
        }

        .org-entity-avatar.is-active {
          background: linear-gradient(135deg, var(--pms-primary) 0%, var(--pms-primary-hover) 100%);
        }

        .org-entity-avatar.is-inactive {
          background-color: var(--pms-secondary);
        }

        @media (min-width: 1400px) {
          .org-filter-bar {
            grid-template-columns: minmax(0, 1fr) 210px 160px 120px;
          }
        }
      `}</style>
    </div>
  );
}
