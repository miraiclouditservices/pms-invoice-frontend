'use client';

import React, { useEffect, useState } from 'react';
import { apiClient } from '../../lib/apiClient';
import { useAuth } from '../../context/AuthContext';
import Link from 'next/link';

interface SubscriptionPlan {
  _id: string;
  planName: string;
  planCode?: string;
  monthlyPrice?: number;
}

interface OrganisationItem {
  _id: string;
  name: string;
  code: string;
  type: string;
  primaryContactName: string;
  contactEmail: string;
  contactPhone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  subscriptionPlanId?: SubscriptionPlan | any;
  status: string;
  maxProperties?: number;
  maxUsers?: number;
  createdAt?: string;
}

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
    maxUsers: 100
  };

  const [formData, setFormData] = useState(initialFormData);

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
    const updated: any = { name: nameVal };
    if (!formData.code || formData.code === formData.name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 8)) {
      const generatedCode = nameVal.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 8);
      updated.code = generatedCode;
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
        apiClient.get('/platform/subscriptions')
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
        subscriptionPlanId: formData.subscriptionPlanId || null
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
              primaryRole: 'ORGANISATION_OWNER'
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
          loginUrl: typeof window !== 'undefined' ? `${window.location.origin}/login` : 'http://localhost:3000/login'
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
        maxUsers: selectedOrg.maxUsers
      });
      if (res.data?.success) {
        setShowEditModal(false);
        setSelectedOrg(null);
        loadData();
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error updating organisation');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Quick Toggle Status
  const handleToggleStatus = async (org: OrganisationItem) => {
    const nextStatus = org.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const confirmMsg = `Are you sure you want to change the status of "${org.name}" to ${nextStatus}?`;
    if (!window.confirm(confirmMsg)) return;

    try {
      const res = await apiClient.put(`/platform/organisations/${org._id}`, { status: nextStatus });
      if (res.data?.success) {
        loadData();
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update status');
    }
  };

  // Handle Delete / Archive
  const handleDeleteOrg = async (org: OrganisationItem) => {
    if (!window.confirm(`Are you sure you want to archive organisation "${org.name}" (${org.code})? This will suspend all associated tenant users and properties.`)) {
      return;
    }
    try {
      const res = await apiClient.delete(`/platform/organisations/${org._id}`);
      if (res.data?.success) {
        loadData();
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to archive organisation');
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
    const matchesSearch =
      org.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      org.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      org.contactEmail?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      org.primaryContactName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      org.city?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesType = typeFilter === 'ALL' || org.type === typeFilter;
    const matchesStatus = statusFilter === 'ALL' || org.status === statusFilter;

    return matchesSearch && matchesType && matchesStatus;
  });

  const totalActive = organisations.filter(o => o.status === 'ACTIVE').length;
  const totalSuspended = organisations.filter(o => o.status === 'SUSPENDED').length;

  return (
    <div className="container-fluid px-3 px-md-4 py-4" style={{ maxWidth: '1440px' }}>
      {/* Top Header Banner */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4 pb-3 border-bottom">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <span
              className="badge px-2.5 py-1 fw-bold text-uppercase"
              style={{
                backgroundColor: '#EFF6FF',
                color: '#2563EB',
                borderRadius: '6px',
                fontSize: '0.7rem',
                letterSpacing: '0.05em'
              }}
            >
              Multi-Tenant SaaS
            </span>
            <span className="badge bg-light text-secondary border rounded-pill px-2.5 py-1" style={{ fontSize: '0.75rem' }}>
              {organisations.length} Onboarded
            </span>
          </div>
          <h2 className="fw-bold mb-1 text-dark" style={{ letterSpacing: '-0.025em', fontSize: '1.75rem' }}>
            Subscriber Organisations
          </h2>
          <p className="text-secondary mb-0 small">
            Manage multi-tenant subscriber spaces, administrator credentials, SaaS tiers, and operational limits.
          </p>
        </div>
        <div className="d-flex gap-2">
          <button
            onClick={() => {
              setFormData({
                ...initialFormData,
                subscriptionPlanId: plans.length > 0 ? plans[0]._id : ''
              });
              setFormError('');
              generateStrongPassword();
              setShowCreateModal(true);
            }}
            className="btn text-white d-flex align-items-center gap-2 shadow-sm"
            style={{
              background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
              borderRadius: '12px',
              padding: '10px 20px',
              fontWeight: 600,
              border: 'none',
              boxShadow: '0 4px 14px rgba(15, 23, 42, 0.2)'
            }}
          >
            <i className="bi bi-plus-circle-fill text-primary" style={{ fontSize: '1.05rem' }}></i>
            <span>Add New Organisation</span>
          </button>
        </div>
      </div>

      {/* Modern KPI Cards */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-xl-3">
          <div
            className="pms-card p-3.5 d-flex align-items-center gap-3"
            style={{
              borderRadius: '16px',
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)'
            }}
          >
            <div
              className="rounded-4 d-flex align-items-center justify-content-center text-primary flex-shrink-0"
              style={{
                width: '52px',
                height: '52px',
                background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)',
                fontSize: '1.45rem'
              }}
            >
              <i className="bi bi-building"></i>
            </div>
            <div>
              <div className="text-secondary small fw-medium" style={{ fontSize: '0.8rem' }}>Total Organisations</div>
              <div className="h3 fw-bold mb-0 text-dark" style={{ letterSpacing: '-0.02em' }}>{organisations.length}</div>
            </div>
          </div>
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <div
            className="pms-card p-3.5 d-flex align-items-center gap-3"
            style={{
              borderRadius: '16px',
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)'
            }}
          >
            <div
              className="rounded-4 d-flex align-items-center justify-content-center text-success flex-shrink-0"
              style={{
                width: '52px',
                height: '52px',
                background: 'linear-gradient(135deg, #F0FDF4 0%, #DCFCE7 100%)',
                fontSize: '1.45rem'
              }}
            >
              <i className="bi bi-check-circle-fill"></i>
            </div>
            <div>
              <div className="text-secondary small fw-medium" style={{ fontSize: '0.8rem' }}>Active Tenants</div>
              <div className="h3 fw-bold mb-0 text-success" style={{ letterSpacing: '-0.02em' }}>{totalActive}</div>
            </div>
          </div>
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <div
            className="pms-card p-3.5 d-flex align-items-center gap-3"
            style={{
              borderRadius: '16px',
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)'
            }}
          >
            <div
              className="rounded-4 d-flex align-items-center justify-content-center text-warning flex-shrink-0"
              style={{
                width: '52px',
                height: '52px',
                background: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)',
                fontSize: '1.45rem'
              }}
            >
              <i className="bi bi-pause-circle-fill"></i>
            </div>
            <div>
              <div className="text-secondary small fw-medium" style={{ fontSize: '0.8rem' }}>Suspended Spaces</div>
              <div className="h3 fw-bold mb-0 text-warning" style={{ letterSpacing: '-0.02em' }}>{totalSuspended}</div>
            </div>
          </div>
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <div
            className="pms-card p-3.5 d-flex align-items-center gap-3"
            style={{
              borderRadius: '16px',
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)'
            }}
          >
            <div
              className="rounded-4 d-flex align-items-center justify-content-center text-info flex-shrink-0"
              style={{
                width: '52px',
                height: '52px',
                background: 'linear-gradient(135deg, #F0F9FF 0%, #E0F2FE 100%)',
                fontSize: '1.45rem'
              }}
            >
              <i className="bi bi-shield-check"></i>
            </div>
            <div>
              <div className="text-secondary small fw-medium" style={{ fontSize: '0.8rem' }}>SaaS Subscription Tiers</div>
              <div className="h3 fw-bold mb-0 text-dark" style={{ letterSpacing: '-0.02em' }}>{plans.length} Plans</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Card with Modern Search & Filter */}
      <div
        className="pms-card p-3 p-md-4"
        style={{
          borderRadius: '20px',
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          boxShadow: '0 10px 30px -10px rgba(15, 23, 42, 0.06)'
        }}
      >
        <div className="row g-2.5 mb-3 pb-3 border-bottom align-items-center">
          <div className="col-12 col-md-5">
            <div className="position-relative">
              <i
                className="bi bi-search position-absolute top-50 translate-middle-y text-secondary"
                style={{ left: '16px', fontSize: '0.95rem' }}
              ></i>
              <input
                type="text"
                className="form-control"
                placeholder="Search by name, code, admin email, contact person, or city..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{
                  paddingLeft: '44px',
                  borderRadius: '12px',
                  height: '44px',
                  backgroundColor: '#F8FAFC',
                  borderColor: '#E2E8F0',
                  fontSize: '0.88rem'
                }}
              />
            </div>
          </div>
          <div className="col-6 col-md-3">
            <select
              className="form-select"
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value)}
              style={{
                borderRadius: '12px',
                height: '44px',
                backgroundColor: '#F8FAFC',
                borderColor: '#E2E8F0',
                fontSize: '0.88rem'
              }}
            >
              <option value="ALL">All Property Types</option>
              <option value="RESIDENTIAL">Residential Society</option>
              <option value="COMMERCIAL">Commercial Complex</option>
              <option value="COWORKING">Co-working Space</option>
              <option value="MIXED">Mixed-Use Project</option>
            </select>
          </div>
          <div className="col-6 col-md-2">
            <select
              className="form-select"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              style={{
                borderRadius: '12px',
                height: '44px',
                backgroundColor: '#F8FAFC',
                borderColor: '#E2E8F0',
                fontSize: '0.88rem'
              }}
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="TRIAL">Trial</option>
            </select>
          </div>
          <div className="col-12 col-md-2 text-md-end">
            <button
              onClick={loadData}
              className="btn btn-outline-secondary w-100 d-flex align-items-center justify-content-center gap-1.5"
              style={{ borderRadius: '12px', height: '44px', fontWeight: 500 }}
              title="Refresh list"
            >
              <i className="bi bi-arrow-clockwise"></i>
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Table View */}
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status"></div>
            <p className="text-secondary small mt-2 mb-0">Loading subscriber organisations...</p>
          </div>
        ) : filteredOrganisations.length === 0 ? (
          <div className="text-center py-5">
            <div
              className="rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3 text-secondary"
              style={{ width: '64px', height: '64px', backgroundColor: '#F1F5F9', fontSize: '1.8rem' }}
            >
              <i className="bi bi-inbox"></i>
            </div>
            <h5 className="fw-bold mb-1">No organisations found</h5>
            <p className="text-secondary small mb-3">
              {searchQuery || typeFilter !== 'ALL' || statusFilter !== 'ALL'
                ? 'Try adjusting your search criteria or filters.'
                : 'Click "Add New Organisation" above to onboard your first subscriber.'}
            </p>
            {searchQuery && (
              <button
                className="btn btn-outline-primary btn-sm rounded-pill px-3"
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
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light text-secondary small text-uppercase" style={{ fontSize: '0.72rem', letterSpacing: '0.04em' }}>
                <tr>
                  <th style={{ minWidth: '240px', padding: '14px 16px' }}>Organisation</th>
                  <th>Type</th>
                  <th>Primary Admin / Contact</th>
                  <th>Location</th>
                  <th>Plan & Capacity</th>
                  <th>Status</th>
                  <th className="text-end" style={{ minWidth: '130px', paddingRight: '16px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrganisations.map(org => {
                  const planName = org.subscriptionPlanId?.planName || 'Standard Plan';
                  const monthlyPrice = org.subscriptionPlanId?.monthlyPrice;

                  return (
                    <tr key={org._id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '14px 16px' }}>
                        <div className="d-flex align-items-center gap-3">
                          <div
                            className="rounded-3 d-flex align-items-center justify-content-center fw-bold text-white flex-shrink-0 shadow-sm"
                            style={{
                              width: '42px',
                              height: '42px',
                              background:
                                org.status === 'ACTIVE'
                                  ? 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)'
                                  : 'linear-gradient(135deg, #64748B 0%, #475569 100%)',
                              fontSize: '0.95rem'
                            }}
                          >
                            {org.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="fw-bold text-dark" style={{ fontSize: '0.92rem' }}>{org.name}</div>
                            <span
                              className="badge bg-light text-secondary border font-monospace mt-0.5"
                              style={{ fontSize: '0.72rem', letterSpacing: '0.04em' }}
                            >
                              CODE: {org.code}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span
                          className="badge border px-2.5 py-1"
                          style={{
                            backgroundColor: '#F8FAFC',
                            color: '#334155',
                            borderRadius: '6px',
                            fontSize: '0.74rem'
                          }}
                        >
                          {org.type}
                        </span>
                      </td>
                      <td>
                        <div className="fw-semibold text-dark" style={{ fontSize: '0.88rem' }}>
                          {org.primaryContactName}
                        </div>
                        <div className="text-secondary small d-flex align-items-center gap-1.5 mt-0.5" style={{ fontSize: '0.8rem' }}>
                          <i className="bi bi-envelope text-primary opacity-75"></i>
                          <span>{org.contactEmail}</span>
                        </div>
                        {org.contactPhone && (
                          <div className="text-muted small d-flex align-items-center gap-1.5" style={{ fontSize: '0.76rem' }}>
                            <i className="bi bi-telephone text-muted"></i>
                            <span>{org.contactPhone}</span>
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="text-dark small fw-medium">
                          {org.city || 'Hyderabad'}, {org.state || 'Telangana'}
                        </div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                          {org.country || 'India'}
                        </div>
                      </td>
                      <td>
                        <span
                          className="badge mb-1 d-inline-block px-2.5 py-1"
                          style={{
                            backgroundColor: '#EFF6FF',
                            color: '#1E40AF',
                            borderRadius: '6px',
                            fontSize: '0.74rem'
                          }}
                        >
                          {planName} {monthlyPrice ? `(₹${monthlyPrice}/mo)` : ''}
                        </span>
                        <div className="text-secondary" style={{ fontSize: '0.74rem' }}>
                          Limit: {org.maxProperties || 5} Props • {org.maxUsers || 100} Users
                        </div>
                      </td>
                      <td>
                        <span
                          className="badge px-2.5 py-1"
                          style={{
                            borderRadius: '20px',
                            fontSize: '0.74rem',
                            fontWeight: 600,
                            backgroundColor:
                              org.status === 'ACTIVE'
                                ? '#DCFCE7'
                                : org.status === 'SUSPENDED'
                                  ? '#FEF3C7'
                                  : '#F1F5F9',
                            color:
                              org.status === 'ACTIVE'
                                ? '#166534'
                                : org.status === 'SUSPENDED'
                                  ? '#92400E'
                                  : '#475569'
                          }}
                        >
                          <i className="bi bi-circle-fill me-1" style={{ fontSize: '0.45rem' }}></i>
                          {org.status}
                        </span>
                      </td>
                      <td className="text-end" style={{ paddingRight: '16px' }}>
                        <div className="btn-group btn-group-sm">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedOrg(org);
                              setShowViewModal(true);
                            }}
                            className="btn btn-outline-secondary"
                            style={{ borderRadius: '8px 0 0 8px' }}
                            title="View Details"
                          >
                            <i className="bi bi-eye"></i>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedOrg({ ...org });
                              setShowEditModal(true);
                            }}
                            className="btn btn-outline-secondary"
                            title="Edit Organisation"
                          >
                            <i className="bi bi-pencil"></i>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(org)}
                            className={`btn ${org.status === 'ACTIVE' ? 'btn-outline-warning' : 'btn-outline-success'}`}
                            title={org.status === 'ACTIVE' ? 'Suspend Organisation' : 'Activate Organisation'}
                          >
                            <i className={`bi ${org.status === 'ACTIVE' ? 'bi-pause' : 'bi-play'}`}></i>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteOrg(org)}
                            className="btn btn-outline-danger"
                            style={{ borderRadius: '0 8px 8px 0' }}
                            title="Archive Organisation"
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* ULTRA-MODERN SUCCESS CREDENTIALS MODAL                                    */}
      {/* ========================================================================= */}
      {createdCredentials && (
        <div
          className="modal show d-block"
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(10px)',
            zIndex: 1060
          }}
        >
          <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: '560px' }}>
            <div
              className="modal-content border-0 shadow-lg text-dark"
              style={{
                borderRadius: '26px',
                overflow: 'hidden',
                boxShadow: '0 25px 60px -15px rgba(15, 23, 42, 0.35)',
                backgroundColor: '#FFFFFF'
              }}
            >
              {/* Top Accent Gradient Header */}
              <div
                style={{
                  height: '6px',
                  background: 'linear-gradient(90deg, #10B981 0%, #3B82F6 50%, #6366F1 100%)'
                }}
              ></div>

              {/* Modal Body */}
              <div className="modal-body p-4 p-sm-5 text-center">
                {/* Floating Emerald Success Icon */}
                <div
                  style={{
                    width: '68px',
                    height: '68px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                    boxShadow: '0 12px 28px -4px rgba(16, 185, 129, 0.4), 0 0 0 8px rgba(16, 185, 129, 0.12)'
                  }}
                  className="d-flex align-items-center justify-content-center text-white mx-auto mb-3"
                >
                  <i className="bi bi-check-lg" style={{ fontSize: '2.4rem' }}></i>
                </div>

                <span
                  className="badge px-3 py-1 mb-2 fw-semibold"
                  style={{
                    backgroundColor: '#ECFDF5',
                    color: '#065F46',
                    borderRadius: '30px',
                    fontSize: '0.72rem',
                    letterSpacing: '0.06em'
                  }}
                >
                  TENANT ONBOARDED SUCCESSFULLY
                </span>

                <h4 className="fw-bold text-dark mb-1" style={{ letterSpacing: '-0.025em', fontSize: '1.45rem' }}>
                  Organisation Created Successfully!
                </h4>
                <p className="text-secondary small mb-4">
                  The tenant space and primary administrator account have been initialized.
                </p>

                {/* Organisation Identity Card */}
                <div
                  className="d-flex align-items-center justify-content-between p-3 rounded-4 mb-3 text-start"
                  style={{
                    background: 'linear-gradient(135deg, #F8FAFC 0%, #F1F5F9 100%)',
                    border: '1px solid #E2E8F0'
                  }}
                >
                  <div className="d-flex align-items-center gap-3">
                    <div
                      className="rounded-3 d-flex align-items-center justify-content-center fw-bold text-white shadow-sm flex-shrink-0"
                      style={{
                        width: '42px',
                        height: '42px',
                        background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                        fontSize: '1rem'
                      }}
                    >
                      {createdCredentials.orgName.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="fw-bold text-dark" style={{ fontSize: '0.95rem' }}>
                        {createdCredentials.orgName}
                      </div>
                      <span className="badge bg-white text-secondary border font-monospace" style={{ fontSize: '0.72rem' }}>
                        CODE: {createdCredentials.orgCode}
                      </span>
                    </div>
                  </div>
                  <span
                    className="badge rounded-pill px-2.5 py-1"
                    style={{ backgroundColor: '#DCFCE7', color: '#166534', fontSize: '0.75rem' }}
                  >
                    <i className="bi bi-circle-fill me-1" style={{ fontSize: '0.45rem' }}></i> Active
                  </span>
                </div>

                {/* Interactive Credential Cards List */}
                <div className="d-flex flex-column gap-2 mb-3 text-start">
                  {/* Item 1: Login Portal */}
                  <div
                    className="p-3 rounded-3 d-flex align-items-center justify-content-between"
                    style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0' }}
                  >
                    <div className="d-flex align-items-center gap-2.5 overflow-hidden">
                      <div
                        className="rounded-2 d-flex align-items-center justify-content-center text-primary flex-shrink-0"
                        style={{ width: '34px', height: '34px', backgroundColor: '#EFF6FF', fontSize: '1rem' }}
                      >
                        <i className="bi bi-globe"></i>
                      </div>
                      <div className="overflow-hidden">
                        <div className="text-secondary small" style={{ fontSize: '0.72rem', fontWeight: 600 }}>
                          LOGIN PORTAL
                        </div>
                        <a
                          href={createdCredentials.loginUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="fw-bold text-decoration-none text-truncate d-block"
                          style={{ color: '#2563EB', fontSize: '0.86rem' }}
                        >
                          {createdCredentials.loginUrl} <i className="bi bi-box-arrow-up-right small ms-0.5"></i>
                        </a>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(createdCredentials.loginUrl, 'url')}
                      className={`btn btn-sm ${copiedKey === 'url' ? 'btn-success text-white' : 'btn-outline-secondary'}`}
                      style={{ borderRadius: '8px', fontSize: '0.74rem', padding: '4px 10px', flexShrink: 0 }}
                      title="Copy URL"
                    >
                      {copiedKey === 'url' ? (
                        <>
                          <i className="bi bi-check2 me-1"></i>Copied
                        </>
                      ) : (
                        <>
                          <i className="bi bi-copy me-1"></i>Copy
                        </>
                      )}
                    </button>
                  </div>

                  {/* Item 2: Admin Email */}
                  <div
                    className="p-3 rounded-3 d-flex align-items-center justify-content-between"
                    style={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0' }}
                  >
                    <div className="d-flex align-items-center gap-2.5 overflow-hidden">
                      <div
                        className="rounded-2 d-flex align-items-center justify-content-center text-primary flex-shrink-0"
                        style={{ width: '34px', height: '34px', backgroundColor: '#EFF6FF', fontSize: '1rem' }}
                      >
                        <i className="bi bi-envelope"></i>
                      </div>
                      <div className="overflow-hidden">
                        <div className="text-secondary small" style={{ fontSize: '0.72rem', fontWeight: 600 }}>
                          ADMIN EMAIL
                        </div>
                        <div className="fw-bold text-dark font-monospace text-truncate" style={{ fontSize: '0.88rem' }}>
                          {createdCredentials.adminEmail}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(createdCredentials.adminEmail, 'email')}
                      className={`btn btn-sm ${copiedKey === 'email' ? 'btn-success text-white' : 'btn-outline-secondary'}`}
                      style={{ borderRadius: '8px', fontSize: '0.74rem', padding: '4px 10px', flexShrink: 0 }}
                      title="Copy Email"
                    >
                      {copiedKey === 'email' ? (
                        <>
                          <i className="bi bi-check2 me-1"></i>Copied
                        </>
                      ) : (
                        <>
                          <i className="bi bi-copy me-1"></i>Copy
                        </>
                      )}
                    </button>
                  </div>

                  {/* Item 3: Admin Password */}
                  <div
                    className="p-3 rounded-3 d-flex align-items-center justify-content-between"
                    style={{
                      backgroundColor: '#F0FDF4',
                      border: '1px solid #BBF7D0'
                    }}
                  >
                    <div className="d-flex align-items-center gap-2.5 overflow-hidden">
                      <div
                        className="rounded-2 d-flex align-items-center justify-content-center text-success flex-shrink-0"
                        style={{ width: '34px', height: '34px', backgroundColor: '#DCFCE7', fontSize: '1rem' }}
                      >
                        <i className="bi bi-shield-lock-fill"></i>
                      </div>
                      <div className="overflow-hidden">
                        <div className="text-secondary small" style={{ fontSize: '0.72rem', fontWeight: 600 }}>
                          ADMIN PASSWORD
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          <span
                            className="fw-bold font-monospace"
                            style={{
                              fontSize: '0.94rem',
                              color: '#166534',
                              letterSpacing: showCredPassword ? 'normal' : '0.2em'
                            }}
                          >
                            {showCredPassword ? createdCredentials.adminPassword : '••••••••••••'}
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowCredPassword(!showCredPassword)}
                            className="btn btn-link p-0 text-secondary text-decoration-none"
                            style={{ fontSize: '0.85rem' }}
                            title={showCredPassword ? 'Hide password' : 'Show password'}
                          >
                            <i className={`bi ${showCredPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                          </button>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(createdCredentials.adminPassword, 'password')}
                      className={`btn btn-sm ${copiedKey === 'password' ? 'btn-success text-white' : 'btn-outline-success'}`}
                      style={{ borderRadius: '8px', fontSize: '0.74rem', padding: '4px 10px', flexShrink: 0 }}
                      title="Copy Password"
                    >
                      {copiedKey === 'password' ? (
                        <>
                          <i className="bi bi-check2 me-1"></i>Copied
                        </>
                      ) : (
                        <>
                          <i className="bi bi-copy me-1"></i>Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Helpful Instruction Alert */}
                <div
                  className="p-3 rounded-3 d-flex align-items-start gap-2.5 mb-4 text-start"
                  style={{
                    backgroundColor: '#F0F9FF',
                    border: '1px solid #BAE6FD',
                    color: '#0369A1'
                  }}
                >
                  <i className="bi bi-info-circle-fill flex-shrink-0 mt-0.5" style={{ fontSize: '1rem', color: '#0284C7' }}></i>
                  <div style={{ fontSize: '0.78rem', lineHeight: 1.45 }}>
                    Copy these credentials and share them with the organisation owner. They can now immediately log in
                    at <strong>/login</strong> to manage their properties and units.
                  </div>
                </div>

                {/* Bottom Action Buttons */}
                <div className="d-flex flex-column flex-sm-row gap-2.5">
                  <button
                    type="button"
                    onClick={copyAllCredentials}
                    className={`btn flex-fill d-flex align-items-center justify-content-center gap-2 ${copiedKey === 'all' ? 'btn-success' : 'btn-dark'
                      }`}
                    style={{
                      borderRadius: '12px',
                      padding: '11px 20px',
                      fontWeight: 600,
                      fontSize: '0.9rem',
                      transition: 'all 0.2s ease',
                      boxShadow: '0 4px 14px rgba(15, 23, 42, 0.18)'
                    }}
                  >
                    <i className={`bi ${copiedKey === 'all' ? 'bi-clipboard-check' : 'bi-clipboard'}`}></i>
                    <span>{copiedKey === 'all' ? 'All Credentials Copied!' : 'Copy All Credentials'}</span>
                  </button>

                  <button
                    type="button"
                    className="btn btn-outline-secondary px-4"
                    onClick={() => setCreatedCredentials(null)}
                    style={{
                      borderRadius: '12px',
                      padding: '11px 24px',
                      fontWeight: 600,
                      fontSize: '0.9rem'
                    }}
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ADD NEW ORGANISATION MODAL (Clean Multi-Section Layout with Password)     */}
      {/* ========================================================================= */}
      {showCreateModal && (
        <div
          className="modal show d-block"
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.72)',
            backdropFilter: 'blur(8px)',
            zIndex: 1050
          }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div
              className="modal-content border-0 shadow-lg"
              style={{ borderRadius: '24px', overflow: 'hidden' }}
            >
              <div
                className="modal-header text-white px-4 py-3.5"
                style={{ backgroundColor: '#0F172A', borderBottom: '1px solid #1E293B' }}
              >
                <div>
                  <h5 className="modal-title fw-bold mb-0">Add New Subscriber Organisation</h5>
                  <small style={{ color: '#94A3B8', fontSize: '0.8rem' }}>
                    Provision a multi-tenant tenant space and initialize the administrator account
                  </small>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setShowCreateModal(false)}
                ></button>
              </div>

              <form onSubmit={handleCreateSubmit}>
                <div className="modal-body p-4" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
                  {formError && (
                    <div className="alert alert-danger py-2 px-3 mb-3 small d-flex align-items-center gap-2 rounded-3">
                      <i className="bi bi-exclamation-triangle-fill flex-shrink-0"></i>
                      <span>{formError}</span>
                    </div>
                  )}

                  {/* Section 1: Organisation Identity */}
                  <div className="mb-4">
                    <h6 className="fw-bold text-dark d-flex align-items-center gap-2 mb-3">
                      <div
                        className="rounded-2 d-flex align-items-center justify-content-center text-primary"
                        style={{ width: '28px', height: '28px', backgroundColor: '#EFF6FF', fontSize: '0.9rem' }}
                      >
                        <i className="bi bi-building"></i>
                      </div>
                      <span>1. Organisation Identity</span>
                    </h6>
                    <div className="row g-3">
                      <div className="col-12 col-md-8">
                        <label className="form-label small fw-semibold text-secondary">Organisation Name *</label>
                        <input
                          type="text"
                          className="form-control"
                          required
                          placeholder="e.g. Skyline Luxury Residences"
                          value={formData.name}
                          onChange={e => handleNameChange(e.target.value)}
                          style={{ borderRadius: '10px', height: '42px' }}
                        />
                      </div>
                      <div className="col-12 col-md-4">
                        <label className="form-label small fw-semibold text-secondary">Code (Uppercase) *</label>
                        <input
                          type="text"
                          className="form-control font-monospace"
                          required
                          placeholder="e.g. SKYLINE"
                          value={formData.code}
                          onChange={e => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                          style={{ borderRadius: '10px', height: '42px' }}
                        />
                        <div className="form-text" style={{ fontSize: '0.72rem' }}>Unique identifier code</div>
                      </div>
                      <div className="col-12 col-md-4">
                        <label className="form-label small fw-semibold text-secondary">Property Type</label>
                        <select
                          className="form-select"
                          value={formData.type}
                          onChange={e => setFormData({ ...formData, type: e.target.value })}
                          style={{ borderRadius: '10px', height: '42px' }}
                        >
                          <option value="RESIDENTIAL">Residential Society</option>
                          <option value="COMMERCIAL">Commercial Hub</option>
                          <option value="COWORKING">Co-working Space</option>
                          <option value="MIXED">Mixed-Use Project</option>
                        </select>
                      </div>
                      <div className="col-12 col-md-4">
                        <label className="form-label small fw-semibold text-secondary">City</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. Hyderabad"
                          value={formData.city}
                          onChange={e => setFormData({ ...formData, city: e.target.value })}
                          style={{ borderRadius: '10px', height: '42px' }}
                        />
                      </div>
                      <div className="col-12 col-md-4">
                        <label className="form-label small fw-semibold text-secondary">State</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. Telangana"
                          value={formData.state}
                          onChange={e => setFormData({ ...formData, state: e.target.value })}
                          style={{ borderRadius: '10px', height: '42px' }}
                        />
                      </div>
                    </div>
                  </div>

                  <hr className="my-3 opacity-25" />

                  {/* Section 2: Administrator & Primary Contact */}
                  <div className="mb-4">
                    <h6 className="fw-bold text-dark d-flex align-items-center gap-2 mb-3">
                      <div
                        className="rounded-2 d-flex align-items-center justify-content-center text-primary"
                        style={{ width: '28px', height: '28px', backgroundColor: '#EFF6FF', fontSize: '0.9rem' }}
                      >
                        <i className="bi bi-person-badge"></i>
                      </div>
                      <span>2. Administrator Account & Contact</span>
                    </h6>
                    <div className="row g-3">
                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold text-secondary">Admin Full Name *</label>
                        <input
                          type="text"
                          className="form-control"
                          required
                          placeholder="e.g. Ramesh Varma"
                          value={formData.primaryContactName}
                          onChange={e => setFormData({ ...formData, primaryContactName: e.target.value })}
                          style={{ borderRadius: '10px', height: '42px' }}
                        />
                      </div>
                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold text-secondary">Contact Phone</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="+91 98765 43210"
                          value={formData.contactPhone}
                          onChange={e => setFormData({ ...formData, contactPhone: e.target.value })}
                          style={{ borderRadius: '10px', height: '42px' }}
                        />
                      </div>
                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold text-secondary">Admin Login Email *</label>
                        <input
                          type="email"
                          className="form-control"
                          required
                          placeholder="admin@organisation.com"
                          value={formData.contactEmail}
                          onChange={e => setFormData({ ...formData, contactEmail: e.target.value })}
                          style={{ borderRadius: '10px', height: '42px' }}
                        />
                        <div className="form-text" style={{ fontSize: '0.72rem' }}>
                          This email will be used to log in at /login as ORGANISATION_OWNER
                        </div>
                      </div>
                      <div className="col-12 col-md-6">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <label className="form-label small fw-semibold text-secondary mb-0">
                            Admin Login Password *
                          </label>
                          <button
                            type="button"
                            onClick={generateStrongPassword}
                            className="btn btn-link btn-sm p-0 text-decoration-none fw-semibold"
                            style={{ fontSize: '0.76rem', color: '#2563EB' }}
                          >
                            <i className="bi bi-magic me-1"></i>Generate Password
                          </button>
                        </div>
                        <div className="position-relative">
                          <input
                            type={showPassword ? 'text' : 'password'}
                            className="form-control font-monospace"
                            required
                            placeholder="Set secure password"
                            value={formData.adminPassword}
                            onChange={e => setFormData({ ...formData, adminPassword: e.target.value })}
                            style={{ paddingRight: '40px', borderRadius: '10px', height: '42px' }}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="btn btn-link position-absolute top-50 translate-middle-y text-secondary p-0 text-decoration-none"
                            style={{ right: '12px' }}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                          >
                            <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                          </button>
                        </div>
                        <div className="form-text" style={{ fontSize: '0.72rem' }}>
                          Minimum 6 characters. You can copy this after creation.
                        </div>
                      </div>
                    </div>
                  </div>

                  <hr className="my-3 opacity-25" />

                  {/* Section 3: Subscription & Capacity Limits */}
                  <div>
                    <h6 className="fw-bold text-dark d-flex align-items-center gap-2 mb-3">
                      <div
                        className="rounded-2 d-flex align-items-center justify-content-center text-primary"
                        style={{ width: '28px', height: '28px', backgroundColor: '#EFF6FF', fontSize: '0.9rem' }}
                      >
                        <i className="bi bi-tag"></i>
                      </div>
                      <span>3. Subscription Plan & SaaS Limits</span>
                    </h6>
                    <div className="row g-3">
                      <div className="col-12 col-md-6">
                        <label className="form-label small fw-semibold text-secondary">Subscription Plan</label>
                        <select
                          className="form-select"
                          value={formData.subscriptionPlanId}
                          onChange={e => setFormData({ ...formData, subscriptionPlanId: e.target.value })}
                          style={{ borderRadius: '10px', height: '42px' }}
                        >
                          <option value="">Standard Plan (Default)</option>
                          {plans.map(p => (
                            <option key={p._id} value={p._id}>
                              {p.planName} {p.monthlyPrice ? `(₹${p.monthlyPrice}/mo)` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="col-6 col-md-3">
                        <label className="form-label small fw-semibold text-secondary">Max Properties</label>
                        <input
                          type="number"
                          min="1"
                          max="1000"
                          className="form-control"
                          value={formData.maxProperties}
                          onChange={e => setFormData({ ...formData, maxProperties: Number(e.target.value) })}
                          style={{ borderRadius: '10px', height: '42px' }}
                        />
                      </div>
                      <div className="col-6 col-md-3">
                        <label className="form-label small fw-semibold text-secondary">Max Users</label>
                        <input
                          type="number"
                          min="5"
                          max="10000"
                          className="form-control"
                          value={formData.maxUsers}
                          onChange={e => setFormData({ ...formData, maxUsers: Number(e.target.value) })}
                          style={{ borderRadius: '10px', height: '42px' }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="modal-footer px-4 py-3 bg-light border-top">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowCreateModal(false)}
                    disabled={submitting}
                    style={{ borderRadius: '10px', fontWeight: 500 }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary d-flex align-items-center gap-2 shadow-sm"
                    disabled={submitting}
                    style={{ borderRadius: '10px', padding: '9px 24px', fontWeight: 600 }}
                  >
                    {submitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                        <span>Provisioning Organisation...</span>
                      </>
                    ) : (
                      <>
                        <i className="bi bi-check-lg"></i>
                        <span>Create Organisation</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* EDIT ORGANISATION MODAL                                                   */}
      {/* ========================================================================= */}
      {showEditModal && selectedOrg && (
        <div
          className="modal show d-block"
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.72)',
            backdropFilter: 'blur(8px)',
            zIndex: 1050
          }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div
              className="modal-content border-0 shadow-lg"
              style={{ borderRadius: '24px', overflow: 'hidden' }}
            >
              <div
                className="modal-header text-white px-4 py-3.5"
                style={{ backgroundColor: '#0F172A', borderBottom: '1px solid #1E293B' }}
              >
                <div>
                  <h5 className="modal-title fw-bold mb-0">Edit Organisation: {selectedOrg.name}</h5>
                  <small style={{ color: '#94A3B8', fontSize: '0.8rem' }}>
                    Update organisation profile, contact details, status, and subscription tier
                  </small>
                </div>

                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setShowEditModal(false)}
                ></button>
              </div>

              <form onSubmit={handleEditSubmit}>
                <div className="modal-body p-4" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                  <div className="row g-3">
                    <div className="col-12 col-md-8">
                      <label className="form-label small fw-semibold text-secondary">Organisation Name</label>
                      <input
                        type="text"
                        className="form-control"
                        required
                        value={selectedOrg.name}
                        onChange={e => setSelectedOrg({ ...selectedOrg, name: e.target.value })}
                        style={{ borderRadius: '10px', height: '42px' }}
                      />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-semibold text-secondary">Code (Read Only)</label>
                      <input
                        type="text"
                        className="form-control bg-light font-monospace"
                        disabled
                        value={selectedOrg.code}
                        style={{ borderRadius: '10px', height: '42px' }}
                      />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-semibold text-secondary">Property Type</label>
                      <select
                        className="form-select"
                        value={selectedOrg.type}
                        onChange={e => setSelectedOrg({ ...selectedOrg, type: e.target.value })}
                        style={{ borderRadius: '10px', height: '42px' }}
                      >
                        <option value="RESIDENTIAL">Residential</option>
                        <option value="COMMERCIAL">Commercial</option>
                        <option value="COWORKING">Co-working</option>
                        <option value="MIXED">Mixed Use</option>
                      </select>
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-semibold text-secondary">Status</label>
                      <select
                        className="form-select"
                        value={selectedOrg.status}
                        onChange={e => setSelectedOrg({ ...selectedOrg, status: e.target.value })}
                        style={{ borderRadius: '10px', height: '42px' }}
                      >
                        <option value="ACTIVE">Active</option>
                        <option value="SUSPENDED">Suspended</option>
                        <option value="TRIAL">Trial</option>
                      </select>
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label small fw-semibold text-secondary">Subscription Plan</label>
                      <select
                        className="form-select"
                        value={selectedOrg.subscriptionPlanId?._id || selectedOrg.subscriptionPlanId || ''}
                        onChange={e => setSelectedOrg({ ...selectedOrg, subscriptionPlanId: e.target.value })}
                        style={{ borderRadius: '10px', height: '42px' }}
                      >
                        <option value="">Standard Plan</option>
                        {plans.map(p => (
                          <option key={p._id} value={p._id}>
                            {p.planName} {p.monthlyPrice ? `(₹${p.monthlyPrice}/mo)` : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold text-secondary">Primary Contact Person</label>
                      <input
                        type="text"
                        className="form-control"
                        required
                        value={selectedOrg.primaryContactName}
                        onChange={e => setSelectedOrg({ ...selectedOrg, primaryContactName: e.target.value })}
                        style={{ borderRadius: '10px', height: '42px' }}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold text-secondary">Contact Email</label>
                      <input
                        type="email"
                        className="form-control"
                        required
                        value={selectedOrg.contactEmail}
                        onChange={e => setSelectedOrg({ ...selectedOrg, contactEmail: e.target.value })}
                        style={{ borderRadius: '10px', height: '42px' }}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label small fw-semibold text-secondary">Contact Phone</label>
                      <input
                        type="text"
                        className="form-control"
                        value={selectedOrg.contactPhone || ''}
                        onChange={e => setSelectedOrg({ ...selectedOrg, contactPhone: e.target.value })}
                        style={{ borderRadius: '10px', height: '42px' }}
                      />
                    </div>
                    <div className="col-12 col-md-3">
                      <label className="form-label small fw-semibold text-secondary">City</label>
                      <input
                        type="text"
                        className="form-control"
                        value={selectedOrg.city || ''}
                        onChange={e => setSelectedOrg({ ...selectedOrg, city: e.target.value })}
                        style={{ borderRadius: '10px', height: '42px' }}
                      />
                    </div>
                    <div className="col-12 col-md-3">
                      <label className="form-label small fw-semibold text-secondary">State</label>
                      <input
                        type="text"
                        className="form-control"
                        value={selectedOrg.state || ''}
                        onChange={e => setSelectedOrg({ ...selectedOrg, state: e.target.value })}
                        style={{ borderRadius: '10px', height: '42px' }}
                      />
                    </div>
                    <div className="col-6 col-md-6">
                      <label className="form-label small fw-semibold text-secondary">Max Properties</label>
                      <input
                        type="number"
                        className="form-control"
                        value={selectedOrg.maxProperties || 5}
                        onChange={e => setSelectedOrg({ ...selectedOrg, maxProperties: Number(e.target.value) })}
                        style={{ borderRadius: '10px', height: '42px' }}
                      />
                    </div>
                    <div className="col-6 col-md-6">
                      <label className="form-label small fw-semibold text-secondary">Max Users</label>
                      <input
                        type="number"
                        className="form-control"
                        value={selectedOrg.maxUsers || 100}
                        onChange={e => setSelectedOrg({ ...selectedOrg, maxUsers: Number(e.target.value) })}
                        style={{ borderRadius: '10px', height: '42px' }}
                      />
                    </div>
                  </div>
                </div>

                <div className="modal-footer px-4 py-3 bg-light border-top">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowEditModal(false)}
                    disabled={submitting}
                    style={{ borderRadius: '10px', fontWeight: 500 }}
                  >
                    Cancel

                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={submitting}
                    style={{ borderRadius: '10px', fontWeight: 600, padding: '9px 24px' }}
                  >
                    {submitting ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VIEW ORGANISATION DETAILS MODAL                                          */}
      {/* ========================================================================= */}
      {showViewModal && selectedOrg && (
        <div
          className="modal show d-block"
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.72)',
            backdropFilter: 'blur(8px)',
            zIndex: 1050
          }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div
              className="modal-content border-0 shadow-lg"
              style={{ borderRadius: '24px', overflow: 'hidden' }}
            >
              <div
                className="modal-header text-white px-4 py-3.5"
                style={{ backgroundColor: '#0F172A', borderBottom: '1px solid #1E293B' }}
              >
                <div>
                  <h5 className="modal-title fw-bold mb-0">{selectedOrg.name}</h5>
                  <small style={{ color: '#94A3B8', fontSize: '0.8rem' }}>Organisation Profile & Configuration</small>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setShowViewModal(false)}
                ></button>
              </div>

              <div className="modal-body p-4">
                <div className="d-flex align-items-center gap-3 mb-4 pb-3 border-bottom">
                  <div
                    className="rounded-3 d-flex align-items-center justify-content-center fw-bold text-white shadow-sm"
                    style={{
                      width: '52px',
                      height: '52px',
                      background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                      fontSize: '1.25rem'
                    }}
                  >
                    {selectedOrg.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h5 className="fw-bold mb-0 text-dark">{selectedOrg.name}</h5>
                    <div className="d-flex align-items-center gap-2 mt-1">
                      <span className="badge bg-light text-secondary border font-monospace">CODE: {selectedOrg.code}</span>
                      <span className="badge bg-light text-dark border">{selectedOrg.type}</span>
                      <span
                        className="badge px-2.5 py-1"
                        style={{
                          borderRadius: '20px',
                          backgroundColor: selectedOrg.status === 'ACTIVE' ? '#DCFCE7' : '#FEF3C7',
                          color: selectedOrg.status === 'ACTIVE' ? '#166534' : '#92400E'
                        }}
                      >

                        {selectedOrg.status}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="row g-3">
                  <div className="col-6">
                    <label className="text-secondary small fw-semibold">Primary Contact</label>
                    <div className="fw-bold text-dark">{selectedOrg.primaryContactName}</div>
                  </div>
                  <div className="col-6">
                    <label className="text-secondary small fw-semibold">Contact Email</label>
                    <div className="fw-bold text-dark text-break">{selectedOrg.contactEmail}</div>
                  </div>
                  <div className="col-6">
                    <label className="text-secondary small fw-semibold">Phone</label>
                    <div className="text-dark">{selectedOrg.contactPhone || '—'}</div>
                  </div>
                  <div className="col-6">
                    <label className="text-secondary small fw-semibold">Location</label>
                    <div className="text-dark">
                      {selectedOrg.city || 'Hyderabad'}, {selectedOrg.state || 'Telangana'}
                    </div>
                  </div>
                  <div className="col-6">
                    <label className="text-secondary small fw-semibold">Subscription Plan</label>
                    <div className="text-primary fw-bold">
                      {selectedOrg.subscriptionPlanId?.planName || 'Standard'}
                    </div>
                  </div>
                  <div className="col-6">
                    <label className="text-secondary small fw-semibold">Limits</label>
                    <div className="text-dark">
                      {selectedOrg.maxProperties || 5} Props • {selectedOrg.maxUsers || 100} Users
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer px-4 py-3 bg-light border-top">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setShowViewModal(false)}
                  style={{ borderRadius: '10px' }}
                >
                  Close
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setShowViewModal(false);
                    setShowEditModal(true);
                  }}
                  style={{ borderRadius: '10px', fontWeight: 600 }}
                >
                  Edit Profile
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
