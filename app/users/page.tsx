'use client';

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  UserPlus,
  Search,
  RefreshCw,
  Building2,
  Phone,
  Ban,
  PlayCircle,
  X,
  Users,
  ShieldCheck,
} from 'lucide-react';
import { apiClient } from '../../lib/apiClient';
import { CustomSelect, type SelectOption } from '../../components/common/CustomSelect';
import { ConfirmationModal } from '../../components/common/ConfirmationModal';
import { AddUserModal, type UserFormData } from '../../components/users/AddUserModal';
import type { ModuleCatalog } from '../../components/users/ModulePermissionsEditor';
import type { ModulePermissionEntry } from '../../context/AuthContext';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';

const ROLE_FILTER_OPTIONS: SelectOption[] = [
  { value: '', label: 'All Roles' },
  { value: 'PLATFORM_OWNER', label: 'Platform Owner' },
  { value: 'ORGANISATION_OWNER', label: 'Organisation Owner' },
  { value: 'PROPERTY_MANAGER', label: 'Property Manager' },
  { value: 'FINANCE_USER', label: 'Finance User' },
  { value: 'TAX_INVOICE_USER', label: 'Tax Invoice User' },
  { value: 'SECURITY_GUARD', label: 'Security Guard' },
  { value: 'MAINTENANCE_STAFF', label: 'Maintenance Staff' },
  { value: 'RESIDENT', label: 'Resident' },
  { value: 'TENANT', label: 'Tenant' },
  { value: 'COWORKING_MEMBER', label: 'Coworking Member' },
  { value: 'VENDOR', label: 'Vendor' },
  { value: 'VIEWER', label: 'Viewer' },
];

const FORM_ROLE_OPTIONS: SelectOption[] = [
  { value: 'PROPERTY_MANAGER', label: 'Property Manager' },
  { value: 'FINANCE_USER', label: 'Finance User' },
  { value: 'TAX_INVOICE_USER', label: 'Tax Invoice User' },
  { value: 'SECURITY_GUARD', label: 'Security Guard' },
  { value: 'MAINTENANCE_STAFF', label: 'Maintenance Staff' },
  { value: 'RESIDENT', label: 'Resident' },
  { value: 'TENANT', label: 'Tenant' },
  { value: 'COWORKING_MEMBER', label: 'Coworking Member' },
  { value: 'VENDOR', label: 'Vendor' },
  { value: 'VIEWER', label: 'Viewer' },
];

const permissionsEqual = (a: ModulePermissionEntry[], b: ModulePermissionEntry[]): boolean => {
  if (a.length !== b.length) return false;
  const mapA = new Map(a.map((e) => [e.module, [...e.actions].sort().join(',')]));
  for (const entry of b) {
    if (mapA.get(entry.module) !== [...entry.actions].sort().join(',')) return false;
  }
  return true;
};

const clonePermissions = (entries?: ModulePermissionEntry[]): ModulePermissionEntry[] =>
  (entries || []).map((e) => ({ module: e.module, actions: [...e.actions] }));

const STATUS_FILTER_OPTIONS: SelectOption[] = [
  { value: '', label: 'All Statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'SUSPENDED', label: 'Suspended' },
  { value: 'PENDING', label: 'Pending' },
];

const formatRoleLabel = (role?: string): string => {
  if (!role) return 'User';
  return role
    .split('_')
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(' ');
};

const getRoleBadgeClass = (role?: string): string => {
  switch ((role || '').toUpperCase()) {
    case 'PLATFORM_OWNER':
    case 'ORGANISATION_OWNER':
    case 'ORGANISATION_ADMIN':
      return 'usr-role-badge--primary';
    case 'PROPERTY_MANAGER':
    case 'FACILITY_MANAGER':
      return 'usr-role-badge--info';
    case 'ACCOUNTANT':
      return 'usr-role-badge--success';
    case 'SECURITY_GUARD':
      return 'usr-role-badge--warning';
    default:
      return 'usr-role-badge--neutral';
  }
};

const getStatusBadgeClass = (status?: string): string => {
  switch ((status || '').toUpperCase()) {
    case 'ACTIVE':
      return 'is-active';
    case 'PENDING':
      return 'is-pending';
    default:
      return 'is-suspended';
  }
};

const getInitials = (firstName?: string, lastName?: string, email?: string): string => {
  const f = (firstName || '').trim().charAt(0);
  const l = (lastName || '').trim().charAt(0);
  if (f || l) return `${f}${l}`.toUpperCase();
  return (email || 'U').trim().charAt(0).toUpperCase();
};

const createInitialForm = (
  defaultPropertyId = '',
  defaultPermissions: ModulePermissionEntry[] = []
): UserFormData => ({
  firstName: '',
  lastName: '',
  email: '',
  mobile: '',
  password: 'Password@123',
  primaryRole: 'PROPERTY_MANAGER',
  propertyId: defaultPropertyId,
  assignedPropertyIds: defaultPropertyId ? [defaultPropertyId] : [],
  modulePermissions: clonePermissions(defaultPermissions),
});

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [properties, setProperties] = useState<any[]>([]);
  const [moduleCatalog, setModuleCatalog] = useState<ModuleCatalog | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingRoleChange, setPendingRoleChange] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [statusBusyId, setStatusBusyId] = useState<string | null>(null);
  const [pendingSuspendUser, setPendingSuspendUser] = useState<any | null>(null);

  const [formData, setFormData] = useState<UserFormData>(() => createInitialForm());

  const loadData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError('');
    try {
      const reqConfig = isManualRefresh ? { headers: { 'x-bypass-cache': '1' } } : undefined;
      const [usersRes, propRes] = await Promise.all([
        apiClient.get('/users', reqConfig),
        apiClient.get('/properties', reqConfig),
      ]);

      if (usersRes.data.success) setUsers(usersRes.data.data || []);
      if (propRes.data.success) {
        const propsList = propRes.data.data || [];
        setProperties(propsList);
        if (propsList.length > 0) {
          setFormData((prev) => (prev.propertyId ? prev : { ...prev, propertyId: propsList[0]._id }));
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load users');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const propertyOptions = useMemo<SelectOption[]>(() => {
    const mapped = properties.map((p) => ({
      value: p._id,
      label: p.name,
      hint: p.code || undefined,
    }));
    if (formData.primaryRole === 'SECURITY_GUARD') {
      return mapped;
    }
    return [{ value: '', label: 'All Properties (Global)' }, ...mapped];
  }, [properties, formData.primaryRole]);

  const loadModuleCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const res = await apiClient.get('/rbac/module-catalog');
      if (res.data?.success) {
        setModuleCatalog(res.data.data);
        return res.data.data as ModuleCatalog;
      }
    } catch (err: any) {
      const status = err?.response?.status;
      const msg =
        status === 404
          ? 'Module permissions endpoint (/rbac/module-catalog) is not available yet. Please restart the backend server.'
          : err?.response?.data?.message || 'Failed to load module permissions catalog.';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setCatalogLoading(false);
    }
    return null;
  }, []);

  const openAddModal = useCallback(async () => {
    setFormError(null);
    setPendingRoleChange(null);
    const catalog = moduleCatalog || (await loadModuleCatalog());
    const defaults = catalog?.roleDefaults?.PROPERTY_MANAGER || [];
    setFormData(createInitialForm(properties[0]?._id || '', defaults));
    setShowModal(true);
  }, [properties, moduleCatalog, loadModuleCatalog]);

  const closeAddModal = useCallback(() => {
    if (submitting) return;
    setShowModal(false);
    setPendingRoleChange(null);
    setFormError(null);
  }, [submitting]);

  const handleFieldChange = useCallback((patch: Partial<UserFormData>) => {
    setFormData((prev) => ({ ...prev, ...patch }));
  }, []);

  const hasCustomPermissions = useMemo(() => {
    if (!moduleCatalog) return false;
    const roleDefaults = moduleCatalog.roleDefaults?.[formData.primaryRole] || [];
    return !permissionsEqual(formData.modulePermissions, roleDefaults);
  }, [moduleCatalog, formData.primaryRole, formData.modulePermissions]);

  const handleRoleChange = useCallback((nextRole: string) => {
    if (nextRole === formData.primaryRole) return;
    const currentDefaults = moduleCatalog?.roleDefaults?.[formData.primaryRole] || [];
    const isCustom = !permissionsEqual(formData.modulePermissions, currentDefaults);
    if (isCustom && formData.modulePermissions.length > 0) {
      setPendingRoleChange(nextRole);
      return;
    }
    const nextDefaults = clonePermissions(moduleCatalog?.roleDefaults?.[nextRole]);
    setPendingRoleChange(null);
    setFormData((prev) => ({
      ...prev,
      primaryRole: nextRole,
      modulePermissions: nextDefaults,
    }));
  }, [formData.primaryRole, formData.modulePermissions, moduleCatalog]);

  const handleApplyPendingRoleDefaults = useCallback(() => {
    if (!pendingRoleChange) return;
    const nextDefaults = clonePermissions(moduleCatalog?.roleDefaults?.[pendingRoleChange]);
    setFormData((prev) => ({
      ...prev,
      primaryRole: pendingRoleChange,
      modulePermissions: nextDefaults,
    }));
    setPendingRoleChange(null);
  }, [pendingRoleChange, moduleCatalog]);

  const handleKeepCustomWithPendingRole = useCallback(() => {
    if (!pendingRoleChange) return;
    setFormData((prev) => ({ ...prev, primaryRole: pendingRoleChange }));
    setPendingRoleChange(null);
  }, [pendingRoleChange]);

  const handlePermissionsChange = useCallback((next: ModulePermissionEntry[]) => {
    setFormData((prev) => ({ ...prev, modulePermissions: next }));
    setFormError(null);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.email.trim()) {
      setFormError('First name, last name, and email address are required.');
      return;
    }
    if (formData.password && formData.password.length < 6) {
      setFormError('Password must be at least 6 characters long.');
      return;
    }
    if (formData.primaryRole === 'SECURITY_GUARD' && !formData.propertyId) {
      setFormError('Please assign a property for this Security Guard account.');
      return;
    }
    if (!formData.modulePermissions || formData.modulePermissions.length === 0) {
      setFormError('Please grant access to at least one module before creating this user.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const assignedIds =
        formData.primaryRole === 'SECURITY_GUARD'
          ? (formData.propertyId ? [formData.propertyId] : [])
          : formData.assignedPropertyIds.length > 0
            ? formData.assignedPropertyIds
            : (formData.propertyId ? [formData.propertyId] : []);

      const res = await apiClient.post('/users', {
        ...formData,
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim().toLowerCase(),
        mobile: formData.mobile.trim(),
        propertyId: assignedIds[0] || '',
        assignedPropertyIds: assignedIds,
        modulePermissions: formData.modulePermissions,
      });
      if (res.data.success) {
        toast.success(`${formData.firstName.trim()} ${formData.lastName.trim()} added successfully.`);
        setShowModal(false);
        setPendingRoleChange(null);
        setFormData(createInitialForm(properties[0]?._id || '', moduleCatalog?.roleDefaults?.PROPERTY_MANAGER || []));
        loadData(true);
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Error creating user';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const applyStatusChange = async (userObj: any, nextStatus: 'ACTIVE' | 'SUSPENDED') => {
    setStatusBusyId(userObj._id);
    try {
      const res = await apiClient.put(`/users/${userObj._id}/status`, { status: nextStatus });
      if (res.data.success) {
        setUsers((prev) =>
          prev.map((u) => (u._id === userObj._id ? { ...u, status: nextStatus } : u))
        );
        const name = `${userObj.firstName || ''} ${userObj.lastName || ''}`.trim() || userObj.email;
        toast.success(
          nextStatus === 'SUSPENDED' ? `${name} has been suspended.` : `${name} is now active.`
        );
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Error updating user status');
    } finally {
      setStatusBusyId(null);
      setPendingSuspendUser(null);
    }
  };

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesSearch =
        !query ||
        (u.firstName && u.firstName.toLowerCase().includes(query)) ||
        (u.lastName && u.lastName.toLowerCase().includes(query)) ||
        (`${u.firstName || ''} ${u.lastName || ''}`.toLowerCase().includes(query)) ||
        (u.email && u.email.toLowerCase().includes(query)) ||
        (u.mobile && u.mobile.includes(query));
      const matchesRole = !roleFilter || u.primaryRole === roleFilter;
      const matchesStatus = !statusFilter || u.status === statusFilter;
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  const hasFilters = Boolean(search.trim() || roleFilter || statusFilter);

  return (
    <section className="usr-canvas" aria-label="Users and Staff Directory">
      <div className="usr-inner">
        {/* Compact Header */}
        <header className="usr-header">
          <div className="usr-heading">
            <h1 className="usr-title">Users &amp; Staff Directory</h1>
            <p className="usr-subtitle">
              Manage platform administrators, managers, supervisors, security guards, and technicians
            </p>
          </div>

          <button type="button" onClick={openAddModal} className="usr-add-btn">
            <UserPlus size={15} strokeWidth={2.1} aria-hidden="true" />
            <span>Add User</span>
          </button>
        </header>

        {/* Unified Search & Filter Toolbar */}
        <div className="usr-toolbar">
          <div className="usr-search-wrap">
            <Search size={14} strokeWidth={2} className="usr-search-icon" aria-hidden="true" />
            <input
              type="text"
              className="usr-search-input"
              placeholder="Search by name, email, or mobile..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search users"
            />
            {search && (
              <button
                type="button"
                className="usr-clear-btn"
                onClick={() => setSearch('')}
                aria-label="Clear search"
              >
                <X size={13} strokeWidth={2.2} />
              </button>
            )}
          </div>

          <div className="usr-filter-select">
            <CustomSelect
              value={roleFilter}
              options={ROLE_FILTER_OPTIONS}
              onChange={setRoleFilter}
              placeholder="All Roles"
              ariaLabel="Filter by role"
            />
          </div>

          <div className="usr-filter-select">
            <CustomSelect
              value={statusFilter}
              options={STATUS_FILTER_OPTIONS}
              onChange={setStatusFilter}
              placeholder="All Statuses"
              ariaLabel="Filter by status"
            />
          </div>

          <div className="usr-toolbar-right">
            <span className="usr-count-pill">
              <Users size={13} strokeWidth={2} aria-hidden="true" />
              <span>Total: {filteredUsers.length}</span>
            </span>
            <button
              type="button"
              className="usr-icon-btn"
              onClick={() => loadData(true)}
              disabled={refreshing}
              title="Refresh users"
              aria-label="Refresh users"
            >
              <RefreshCw
                size={14}
                strokeWidth={2}
                className={refreshing ? 'usr-spin' : undefined}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Main Directory Surface */}
        {loading ? (
          <div className="usr-surface usr-skeleton-wrap" role="status" aria-label="Loading users">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="usr-skel-row" />
            ))}
          </div>
        ) : error ? (
          <div className="usr-surface usr-state-pad">
            <ErrorState message={error} onRetry={() => loadData(true)} />
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="usr-surface usr-state-pad">
            <EmptyState
              title="No Users Found"
              message={
                hasFilters
                  ? 'No user accounts match your current search or filter criteria.'
                  : 'No user accounts have been added yet.'
              }
              actionText={hasFilters ? 'Reset Filters' : 'Add New User'}
              onAction={() => {
                if (hasFilters) {
                  setSearch('');
                  setRoleFilter('');
                  setStatusFilter('');
                } else {
                  openAddModal();
                }
              }}
            />
          </div>
        ) : (
          <div className="usr-surface">
            {/* Desktop Table */}
            <div className="usr-table-wrap">
              <table className="usr-table">
                <thead>
                  <tr>
                    <th className="usr-col-user">User Details</th>
                    <th className="usr-col-role">Role</th>
                    <th className="usr-col-prop">Assigned Property</th>
                    <th className="usr-col-contact">Contact</th>
                    <th className="usr-col-status">Status</th>
                    <th className="usr-col-action usr-text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => {
                    const fullName = `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Unnamed User';
                    const isActive = u.status === 'ACTIVE';
                    const isProtectedOwner = ['ORGANISATION_OWNER', 'PLATFORM_OWNER'].includes(
                      (u.primaryRole || '').toUpperCase()
                    );
                    const isBusy = statusBusyId === u._id;
                    return (
                      <tr key={u._id}>
                        <td>
                          <div className="usr-identity">
                            <span className="usr-avatar" aria-hidden="true">
                              {getInitials(u.firstName, u.lastName, u.email)}
                            </span>
                            <div className="usr-identity-meta">
                              <span className="usr-name" title={fullName}>
                                {fullName}
                              </span>
                              <span className="usr-email" title={u.email}>
                                {u.email}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`usr-role-badge ${getRoleBadgeClass(u.primaryRole)}`}>
                            {formatRoleLabel(u.primaryRole)}
                          </span>
                        </td>
                        <td>
                          {(() => {
                            const assignedList = Array.isArray(u.assignedPropertyIds) && u.assignedPropertyIds.length > 0
                              ? u.assignedPropertyIds
                              : (u.propertyId ? [u.propertyId] : []);
                            const label = assignedList.length === 0
                              ? 'All Properties'
                              : assignedList.length === 1
                                ? (assignedList[0]?.name || 'Assigned Property')
                                : `${assignedList[0]?.name || 'Property'} +${assignedList.length - 1}`;
                            const tooltip = assignedList.length === 0
                              ? 'All Properties'
                              : assignedList.map((p: any) => p?.name).filter(Boolean).join(', ');
                            return (
                              <span className="usr-prop-cell" title={tooltip}>
                                <Building2 size={13} strokeWidth={1.9} className="usr-prop-icon" aria-hidden="true" />
                                <span className="usr-prop-name">{label}</span>
                              </span>
                            );
                          })()}
                        </td>
                        <td>
                          <span className="usr-contact-cell">
                            {u.mobile ? (
                              <>
                                <Phone size={12} strokeWidth={1.9} className="usr-contact-icon" aria-hidden="true" />
                                <span>{u.mobile}</span>
                              </>
                            ) : (
                              <span className="usr-muted">—</span>
                            )}
                          </span>
                        </td>
                        <td>
                          <span className={`usr-status-badge ${getStatusBadgeClass(u.status)}`}>
                            <span className="usr-status-dot" aria-hidden="true" />
                            <span>{u.status || 'UNKNOWN'}</span>
                          </span>
                        </td>
                        <td className="usr-text-right">
                          {isProtectedOwner ? (
                            <span className="usr-protected-pill" title="Owner account cannot be suspended">
                              <ShieldCheck size={12} strokeWidth={2} aria-hidden="true" />
                              <span>Owner</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              className={`usr-action-btn ${isActive ? 'is-danger' : 'is-success'}`}
                              title={isActive ? `Suspend ${fullName}` : `Activate ${fullName}`}
                              onClick={() => {
                                if (isActive) {
                                  setPendingSuspendUser(u);
                                } else {
                                  applyStatusChange(u, 'ACTIVE');
                                }
                              }}
                            >
                              {isBusy ? (
                                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                              ) : isActive ? (
                                <>
                                  <Ban size={13} strokeWidth={2} aria-hidden="true" />
                                  <span>Suspend</span>
                                </>
                              ) : (
                                <>
                                  <PlayCircle size={13} strokeWidth={2} aria-hidden="true" />
                                  <span>Activate</span>
                                </>
                              )}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="usr-mobile-list">
              {filteredUsers.map((u) => {
                const fullName = `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Unnamed User';
                const isActive = u.status === 'ACTIVE';
                const isProtectedOwner = ['ORGANISATION_OWNER', 'PLATFORM_OWNER'].includes(
                  (u.primaryRole || '').toUpperCase()
                );
                const isBusy = statusBusyId === u._id;
                return (
                  <article key={u._id} className="usr-mobile-card">
                    <div className="usr-mobile-top">
                      <div className="usr-identity">
                        <span className="usr-avatar" aria-hidden="true">
                          {getInitials(u.firstName, u.lastName, u.email)}
                        </span>
                        <div className="usr-identity-meta">
                          <span className="usr-name">{fullName}</span>
                          <span className="usr-email">{u.email}</span>
                        </div>
                      </div>
                      <span className={`usr-status-badge ${getStatusBadgeClass(u.status)}`}>
                        <span className="usr-status-dot" aria-hidden="true" />
                        <span>{u.status || 'UNKNOWN'}</span>
                      </span>
                    </div>

                    <div className="usr-mobile-meta">
                      <span className={`usr-role-badge ${getRoleBadgeClass(u.primaryRole)}`}>
                        {formatRoleLabel(u.primaryRole)}
                      </span>
                      <span className="usr-prop-cell">
                        <Building2 size={12} strokeWidth={1.9} className="usr-prop-icon" aria-hidden="true" />
                        <span>{u.propertyId?.name || 'All Properties'}</span>
                      </span>
                      {u.mobile && (
                        <span className="usr-contact-cell">
                          <Phone size={12} strokeWidth={1.9} className="usr-contact-icon" aria-hidden="true" />
                          <span>{u.mobile}</span>
                        </span>
                      )}
                    </div>

                    <div className="usr-mobile-foot">
                      {isProtectedOwner ? (
                        <span className="usr-protected-pill">
                          <ShieldCheck size={12} strokeWidth={2} aria-hidden="true" />
                          <span>Owner</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          className={`usr-action-btn ${isActive ? 'is-danger' : 'is-success'}`}
                          onClick={() => {
                            if (isActive) {
                              setPendingSuspendUser(u);
                            } else {
                              applyStatusChange(u, 'ACTIVE');
                            }
                          }}
                        >
                          {isActive ? (
                            <>
                              <Ban size={13} strokeWidth={2} aria-hidden="true" />
                              <span>Suspend</span>
                            </>
                          ) : (
                            <>
                              <PlayCircle size={13} strokeWidth={2} aria-hidden="true" />
                              <span>Activate</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Portal-Rendered Add User Modal with Module Access & Permissions */}
      <AddUserModal
        isOpen={showModal}
        formData={formData}
        roleOptions={FORM_ROLE_OPTIONS}
        propertyOptions={propertyOptions}
        moduleCatalog={moduleCatalog}
        catalogLoading={catalogLoading}
        hasCustomPermissions={hasCustomPermissions}
        pendingRoleChange={pendingRoleChange}
        submitting={submitting}
        errorMsg={formError}
        onFieldChange={handleFieldChange}
        onRoleChange={handleRoleChange}
        onApplyPendingRoleDefaults={handleApplyPendingRoleDefaults}
        onKeepCustomWithPendingRole={handleKeepCustomWithPendingRole}
        onPermissionsChange={handlePermissionsChange}
        onClose={closeAddModal}
        onSubmit={handleSubmit}
      />

      {/* Smooth Suspend Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(pendingSuspendUser)}
        title="Suspend User Account?"
        message="Are you sure you want to suspend access for this user?"
        itemName={
          pendingSuspendUser
            ? `${pendingSuspendUser.firstName || ''} ${pendingSuspendUser.lastName || ''}`.trim()
            : undefined
        }
        itemCode={pendingSuspendUser?.email}
        warningNote="Suspended users will lose access immediately until reactivated by an administrator."
        confirmText="Yes, Suspend User"
        confirmVariant="warning"
        loading={Boolean(pendingSuspendUser && statusBusyId === pendingSuspendUser._id)}
        loadingText="Suspending..."
        onConfirm={() => {
          if (pendingSuspendUser) {
            applyStatusChange(pendingSuspendUser, 'SUSPENDED');
          }
        }}
        onCancel={() => {
          if (!statusBusyId) setPendingSuspendUser(null);
        }}
      />

      <style jsx global>{`
        /* Layered canvas strictly inside main content — Sidebar & Topbar untouched */
        .usr-canvas {
          margin: -1.5rem -2rem -3rem;
          padding: 1.35rem 1.75rem 2.25rem;
          min-height: calc(100vh - 60px);
          background-color: color-mix(in srgb, var(--pms-border) 28%, var(--pms-bg));
        }

        .usr-inner {
          width: 100%;
          max-width: 1480px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        /* Header */
        .usr-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          flex-wrap: wrap;
          padding-bottom: 14px;
          border-bottom: 1px solid var(--pms-border);
        }

        .usr-heading {
          min-width: 0;
        }

        .usr-title {
          margin: 0;
          font-family: 'Poppins', sans-serif;
          font-size: clamp(1.375rem, 1.8vw, 1.5625rem);
          font-weight: 600;
          line-height: 1.2;
          letter-spacing: -0.025em;
          color: var(--pms-text-main);
        }

        .usr-subtitle {
          margin: 3px 0 0;
          font-size: 0.8125rem;
          color: var(--pms-text-muted);
          line-height: 1.4;
        }

        .usr-add-btn {
          height: 36px;
          padding: 0 15px;
          border-radius: 9px;
          border: 1px solid var(--pms-primary);
          background-color: var(--pms-primary);
          color: var(--pms-card-bg);
          font-size: 0.8125rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          cursor: pointer;
          white-space: nowrap;
          box-shadow: 0 4px 12px -4px color-mix(in srgb, var(--pms-primary) 45%, transparent);
          transition: background-color 0.15s ease, border-color 0.15s ease;
        }

        .usr-add-btn:hover {
          background-color: var(--pms-primary-hover);
          border-color: var(--pms-primary-hover);
        }

        /* Unified Search & Filter Toolbar */
        .usr-toolbar {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
          padding: 10px 12px;
          border-radius: 12px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          box-shadow: 0 1px 2px color-mix(in srgb, var(--pms-text-main) 4%, transparent);
        }

        .usr-search-wrap {
          position: relative;
          flex: 1 1 260px;
          min-width: 200px;
          display: flex;
          align-items: center;
        }

        .usr-search-icon {
          position: absolute;
          left: 11px;
          color: var(--pms-text-muted);
          pointer-events: none;
        }

        .usr-search-input {
          width: 100%;
          height: 38px;
          padding: 0 32px 0 34px;
          border-radius: 8px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          color: var(--pms-text-main);
          font-size: 0.82rem;
          outline: none;
          transition: border-color 0.14s ease, box-shadow 0.14s ease, background-color 0.14s ease;
        }

        .usr-search-input::placeholder {
          color: color-mix(in srgb, var(--pms-text-muted) 80%, transparent);
        }

        .usr-search-input:focus {
          background-color: var(--pms-card-bg);
          border-color: var(--pms-primary);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--pms-primary) 13%, transparent);
        }

        .usr-clear-btn {
          position: absolute;
          right: 7px;
          width: 24px;
          height: 24px;
          border: none;
          border-radius: 6px;
          background: transparent;
          color: var(--pms-text-muted);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }

        .usr-clear-btn:hover {
          color: var(--pms-text-main);
          background-color: var(--pms-border);
        }

        .usr-filter-select {
          flex: 0 0 185px;
          min-width: 155px;
        }

        .usr-toolbar-right {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-left: auto;
          flex-shrink: 0;
        }

        .usr-count-pill {
          height: 34px;
          padding: 0 11px;
          border-radius: 999px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          color: var(--pms-text-main);
          font-size: 0.76rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          white-space: nowrap;
        }

        .usr-icon-btn {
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

        .usr-icon-btn:hover:not(:disabled) {
          border-color: var(--pms-secondary);
          color: var(--pms-text-main);
          background-color: var(--pms-bg);
        }

        .usr-spin {
          animation: usrSpin 0.8s linear infinite;
        }

        /* Main Table Surface */
        .usr-surface {
          border-radius: 12px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          box-shadow: 0 1px 2px color-mix(in srgb, var(--pms-text-main) 4%, transparent);
          overflow: hidden;
        }

        .usr-state-pad {
          padding: 24px 16px;
        }

        .usr-skeleton-wrap {
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .usr-skel-row {
          height: 46px;
          border-radius: 8px;
          background: linear-gradient(
            90deg,
            var(--pms-border) 25%,
            var(--pms-bg) 50%,
            var(--pms-border) 75%
          );
          background-size: 200% 100%;
          animation: usrPulse 1.4s ease-in-out infinite;
        }

        .usr-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .usr-table {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
        }

        .usr-col-user { width: 24%; }
        .usr-col-role { width: 17%; }
        .usr-col-prop { width: 22%; }
        .usr-col-contact { width: 15%; }
        .usr-col-status { width: 10%; }
        .usr-col-action { width: 12%; }

        .usr-table thead th {
          padding: 12px 16px;
          background-color: var(--pms-bg);
          border-bottom: 1px solid var(--pms-border);
          font-size: 0.69rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.045em;
          color: var(--pms-text-muted);
          text-align: left;
          white-space: nowrap;
        }

        .usr-table thead th:first-child,
        .usr-table tbody td:first-child {
          padding-left: 20px;
        }

        .usr-table thead th:last-child,
        .usr-table tbody td:last-child {
          padding-right: 20px;
        }

        .usr-table tbody td {
          padding: 14px 16px;
          border-bottom: 1px solid var(--pms-border);
          vertical-align: middle;
          font-size: 0.8125rem;
          color: var(--pms-text-main);
        }

        .usr-table tbody tr:last-child td {
          border-bottom: none;
        }

        .usr-table tbody tr {
          transition: background-color 0.12s ease;
        }

        .usr-table tbody tr:hover {
          background-color: color-mix(in srgb, var(--pms-bg) 70%, var(--pms-card-bg));
        }

        .usr-text-right {
          text-align: right !important;
        }

        .usr-identity {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 0;
        }

        .usr-avatar {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          background-color: color-mix(in srgb, var(--pms-primary) 12%, var(--pms-card-bg));
          border: 1px solid color-mix(in srgb, var(--pms-primary) 20%, var(--pms-border));
          color: var(--pms-primary);
          font-size: 0.75rem;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .usr-identity-meta {
          display: flex;
          flex-direction: column;
          min-width: 0;
          gap: 1px;
        }

        .usr-name {
          font-size: 0.84rem;
          font-weight: 600;
          color: var(--pms-text-main);
          line-height: 1.3;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .usr-email {
          font-size: 0.74rem;
          color: var(--pms-text-muted);
          line-height: 1.25;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .usr-role-badge {
          display: inline-flex;
          align-items: center;
          padding: 3px 9px;
          border-radius: 6px;
          font-size: 0.71rem;
          font-weight: 600;
          border: 1px solid var(--pms-border);
          white-space: nowrap;
        }

        .usr-role-badge--primary {
          background-color: color-mix(in srgb, var(--pms-primary) 10%, var(--pms-card-bg));
          border-color: color-mix(in srgb, var(--pms-primary) 24%, var(--pms-border));
          color: var(--pms-primary);
        }

        .usr-role-badge--info {
          background-color: var(--pms-bg);
          color: var(--pms-text-main);
        }

        .usr-role-badge--success {
          background-color: color-mix(in srgb, var(--pms-success) 10%, var(--pms-card-bg));
          border-color: color-mix(in srgb, var(--pms-success) 24%, var(--pms-border));
          color: var(--pms-success);
        }

        .usr-role-badge--warning {
          background-color: color-mix(in srgb, var(--pms-warning) 14%, var(--pms-card-bg));
          border-color: color-mix(in srgb, var(--pms-warning) 30%, var(--pms-border));
          color: var(--pms-text-main);
        }

        .usr-role-badge--neutral {
          background-color: var(--pms-bg);
          color: var(--pms-secondary);
        }

        .usr-prop-cell {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          max-width: 100%;
          min-width: 0;
          font-size: 0.8rem;
          color: var(--pms-text-main);
        }

        .usr-prop-icon {
          color: var(--pms-text-muted);
          flex-shrink: 0;
        }

        .usr-prop-name {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .usr-contact-cell {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 0.8rem;
          color: var(--pms-text-main);
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
        }

        .usr-contact-icon {
          color: var(--pms-text-muted);
          flex-shrink: 0;
        }

        .usr-muted {
          color: var(--pms-text-muted);
        }

        .usr-status-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 3px 9px;
          border-radius: 999px;
          font-size: 0.68rem;
          font-weight: 600;
          letter-spacing: 0.02em;
          white-space: nowrap;
        }

        .usr-status-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          flex-shrink: 0;
        }

        .usr-status-badge.is-active {
          background-color: color-mix(in srgb, var(--pms-success) 12%, var(--pms-card-bg));
          color: var(--pms-success);
        }
        .usr-status-badge.is-active .usr-status-dot {
          background-color: var(--pms-success);
        }

        .usr-status-badge.is-pending {
          background-color: color-mix(in srgb, var(--pms-warning) 16%, var(--pms-card-bg));
          color: var(--pms-text-main);
        }
        .usr-status-badge.is-pending .usr-status-dot {
          background-color: var(--pms-warning);
        }

        .usr-status-badge.is-suspended {
          background-color: color-mix(in srgb, var(--pms-danger) 11%, var(--pms-card-bg));
          color: var(--pms-danger);
        }
        .usr-status-badge.is-suspended .usr-status-dot {
          background-color: var(--pms-danger);
        }

        .usr-protected-pill {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 4px 10px;
          border-radius: 999px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          color: var(--pms-text-muted);
          font-size: 0.7rem;
          font-weight: 600;
          white-space: nowrap;
        }

        .usr-action-btn {
          height: 30px;
          padding: 0 11px;
          border-radius: 7px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          font-size: 0.74rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          cursor: pointer;
          white-space: nowrap;
          transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
        }

        .usr-action-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .usr-action-btn.is-danger {
          color: var(--pms-danger);
          border-color: color-mix(in srgb, var(--pms-danger) 30%, var(--pms-border));
        }

        .usr-action-btn.is-danger:hover:not(:disabled) {
          background-color: color-mix(in srgb, var(--pms-danger) 9%, var(--pms-card-bg));
          border-color: var(--pms-danger);
        }

        .usr-action-btn.is-success {
          color: var(--pms-success);
          border-color: color-mix(in srgb, var(--pms-success) 32%, var(--pms-border));
        }

        .usr-action-btn.is-success:hover:not(:disabled) {
          background-color: color-mix(in srgb, var(--pms-success) 10%, var(--pms-card-bg));
          border-color: var(--pms-success);
        }

        /* Mobile Cards */
        .usr-mobile-list {
          display: none;
          flex-direction: column;
        }

        .usr-mobile-card {
          padding: 14px;
          border-bottom: 1px solid var(--pms-border);
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .usr-mobile-card:last-child {
          border-bottom: none;
        }

        .usr-mobile-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 10px;
        }

        .usr-mobile-meta {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px 14px;
        }

        .usr-mobile-foot {
          display: flex;
          justify-content: flex-end;
        }

        @keyframes usrSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes usrPulse {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }

        /* Responsive Breakpoints */
        @media (min-width: 1400px) {
          .usr-canvas {
            margin: -1.75rem calc(-1 * clamp(1.75rem, 2.5vw, 3.5rem)) -3.5rem;
            padding: 1.5rem clamp(1.75rem, 2.5vw, 3rem) 2.5rem;
            min-height: calc(100vh - 60px);
          }
        }

        @media (min-width: 1920px) {
          .usr-canvas {
            margin: -2.25rem calc(-1 * clamp(2.25rem, 3vw, 4.5rem)) -4.5rem;
            padding: 1.75rem clamp(2rem, 3vw, 3.5rem) 3rem;
            min-height: calc(100vh - 62px);
          }
          .usr-inner {
            max-width: 100%;
          }
        }

        @media (min-width: 2560px) {
          .usr-canvas {
            margin: -2.75rem calc(-1 * clamp(2.75rem, 3.5vw, 5.5rem)) -6rem;
            padding: 2rem clamp(2.5rem, 3.5vw, 4.5rem) 3.5rem;
            min-height: calc(100vh - 66px);
          }
        }

        @media (max-width: 1024px) {
          .usr-table {
            table-layout: auto;
            min-width: 720px;
          }
        }

        @media (max-width: 991.98px) {
          .usr-canvas {
            margin: -1.125rem -1rem -2.5rem;
            padding: 1rem 1rem 2rem;
          }
        }

        @media (max-width: 767.98px) {
          .usr-add-btn {
            width: 100%;
          }
          .usr-search-wrap,
          .usr-filter-select {
            flex: 1 1 100%;
            min-width: 0;
          }
          .usr-toolbar-right {
            width: 100%;
            margin-left: 0;
            justify-content: space-between;
          }
          .usr-table-wrap {
            display: none;
          }
          .usr-mobile-list {
            display: flex;
          }
        }
      `}</style>
    </section>
  );
}
