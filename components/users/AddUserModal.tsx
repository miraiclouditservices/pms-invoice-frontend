'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  UserPlus,
  X,
  Eye,
  EyeOff,
  AlertTriangle,
  Check,
  Wand2,
} from 'lucide-react';
import { CustomSelect, type SelectOption } from '../common/CustomSelect';
import {
  ModulePermissionsEditor,
  type ModuleCatalog,
} from './ModulePermissionsEditor';
import type { ModulePermissionEntry } from '../../context/AuthContext';

export interface UserFormData {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  password: string;
  primaryRole: string;
  propertyId: string;
  assignedPropertyIds: string[];
  modulePermissions: ModulePermissionEntry[];
}

const MULTI_PROPERTY_ROLE_SET = new Set([
  'PROPERTY_MANAGER',
  'FINANCE_USER',
  'MAINTENANCE_STAFF',
  'TAX_INVOICE_USER',
  'VIEWER',
]);

interface AddUserModalProps {
  isOpen: boolean;
  formData: UserFormData;
  roleOptions: SelectOption[];
  propertyOptions: SelectOption[];
  moduleCatalog: ModuleCatalog | null;
  catalogLoading: boolean;
  hasCustomPermissions: boolean;
  pendingRoleChange: string | null;
  submitting: boolean;
  errorMsg: string | null;
  onFieldChange: (patch: Partial<UserFormData>) => void;
  onRoleChange: (nextRole: string) => void;
  onApplyPendingRoleDefaults: () => void;
  onKeepCustomWithPendingRole: () => void;
  onPermissionsChange: (next: ModulePermissionEntry[]) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

const generateTempPassword = (): string => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let result = '';
  for (let i = 0; i < 8; i += 1) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `Mirai@${result}`;
};

export const AddUserModal: React.FC<AddUserModalProps> = ({
  isOpen,
  formData,
  roleOptions,
  propertyOptions,
  moduleCatalog,
  catalogLoading,
  hasCustomPermissions,
  pendingRoleChange,
  submitting,
  errorMsg,
  onFieldChange,
  onRoleChange,
  onApplyPendingRoleDefaults,
  onKeepCustomWithPendingRole,
  onPermissionsChange,
  onClose,
  onSubmit,
}) => {
  const [mounted, setMounted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, submitting, onClose]);

  if (!isOpen || !mounted) return null;

  const pendingRoleLabel =
    roleOptions.find((r) => r.value === pendingRoleChange)?.label || pendingRoleChange;

  const modalContent = (
    <div
      className="um-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-user-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div className="um-dialog">
        {/* Compact Clean Header */}
        <header className="um-header">
          <div className="um-header-left">
            <span className="um-header-icon" aria-hidden="true">
              <UserPlus size={17} strokeWidth={2} />
            </span>
            <div className="um-header-text">
              <h2 id="add-user-modal-title" className="um-title">
                Add Platform / Staff User
              </h2>
              <p className="um-subtitle">
                Create an account, assign a role, scope property access, and configure modules
              </p>
            </div>
          </div>
          <button
            type="button"
            className="um-close-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            title="Close"
          >
            <X size={17} strokeWidth={2} />
          </button>
        </header>

        <form onSubmit={onSubmit} className="um-form">
          <div className="um-body">
            {errorMsg && (
              <div className="um-alert" role="alert">
                <AlertTriangle size={15} strokeWidth={2} aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="um-grid">
              <div className="um-field um-span-6">
                <label htmlFor="usr-first-name" className="um-label">
                  First Name <span className="um-req">*</span>
                </label>
                <input
                  id="usr-first-name"
                  type="text"
                  className="um-input"
                  required
                  placeholder="e.g. Ramesh"
                  value={formData.firstName}
                  onChange={(e) => onFieldChange({ firstName: e.target.value })}
                  autoFocus
                />
              </div>

              <div className="um-field um-span-6">
                <label htmlFor="usr-last-name" className="um-label">
                  Last Name <span className="um-req">*</span>
                </label>
                <input
                  id="usr-last-name"
                  type="text"
                  className="um-input"
                  required
                  placeholder="e.g. Kumar"
                  value={formData.lastName}
                  onChange={(e) => onFieldChange({ lastName: e.target.value })}
                />
              </div>

              <div className="um-field um-span-12">
                <label htmlFor="usr-email" className="um-label">
                  Email Address <span className="um-req">*</span>
                </label>
                <input
                  id="usr-email"
                  type="email"
                  className="um-input"
                  required
                  placeholder="staff@organisation.com"
                  value={formData.email}
                  onChange={(e) => onFieldChange({ email: e.target.value })}
                />
              </div>

              <div className="um-field um-span-6">
                <label htmlFor="usr-mobile" className="um-label">
                  Mobile Number
                </label>
                <input
                  id="usr-mobile"
                  type="tel"
                  className="um-input"
                  placeholder="+91 98765 43210"
                  value={formData.mobile}
                  onChange={(e) => onFieldChange({ mobile: e.target.value })}
                />
              </div>

              <div className="um-field um-span-6">
                <div className="um-label-row">
                  <label htmlFor="usr-password" className="um-label">
                    Initial Password
                  </label>
                  <button
                    type="button"
                    className="um-gen-btn"
                    onClick={() => onFieldChange({ password: generateTempPassword() })}
                  >
                    <Wand2 size={11} strokeWidth={2.2} aria-hidden="true" />
                    <span>Generate</span>
                  </button>
                </div>
                <div className="um-password-wrap">
                  <input
                    id="usr-password"
                    type={showPassword ? 'text' : 'password'}
                    className="um-input um-input--password"
                    placeholder="Minimum 6 characters"
                    value={formData.password}
                    onChange={(e) => onFieldChange({ password: e.target.value })}
                  />
                  <button
                    type="button"
                    className="um-eye-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={15} strokeWidth={1.9} /> : <Eye size={15} strokeWidth={1.9} />}
                  </button>
                </div>
              </div>

              <div className="um-field um-span-6">
                <label htmlFor="usr-role" className="um-label">
                  Role <span className="um-req">*</span>
                </label>
                <CustomSelect
                  id="usr-role"
                  value={formData.primaryRole}
                  options={roleOptions}
                  onChange={onRoleChange}
                  placeholder="Select role"
                  ariaLabel="Role"
                  placement="auto"
                />
              </div>

              <div className="um-field um-span-6">
                <label htmlFor="usr-property" className="um-label">
                  Assigned Property {formData.primaryRole === 'SECURITY_GUARD' && <span className="um-req">*</span>}
                </label>
                <CustomSelect
                  id="usr-property"
                  value={formData.propertyId}
                  options={propertyOptions}
                  onChange={(val) => {
                    onFieldChange({
                      propertyId: val,
                      assignedPropertyIds: val ? [val] : [],
                    });
                  }}
                  placeholder={
                    formData.primaryRole === 'SECURITY_GUARD'
                      ? 'Select assigned property'
                      : 'All Properties (Global)'
                  }
                  ariaLabel="Assigned Property"
                  placement="auto"
                />
                {formData.primaryRole === 'SECURITY_GUARD' && (
                  <span className="um-prop-hint">Single-property access locked after login</span>
                )}
              </div>

              {MULTI_PROPERTY_ROLE_SET.has(formData.primaryRole) && propertyOptions.length > 2 && (
                <div className="um-field um-span-12">
                  <span className="um-label">
                    Multi-Property Scope <span className="um-prop-hint-inline">(select one or more authorised properties)</span>
                  </span>
                  <div className="um-prop-chips">
                    {propertyOptions
                      .filter((opt) => opt.value !== '')
                      .map((opt) => {
                        const checked = formData.assignedPropertyIds.includes(opt.value);
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            className={`um-prop-chip ${checked ? 'is-active' : ''}`}
                            onClick={() => {
                              const nextIds = checked
                                ? formData.assignedPropertyIds.filter((id) => id !== opt.value)
                                : [...formData.assignedPropertyIds, opt.value];
                              onFieldChange({
                                assignedPropertyIds: nextIds,
                                propertyId: nextIds[0] || '',
                              });
                            }}
                            aria-pressed={checked}
                          >
                            {checked && <Check size={11} strokeWidth={2.5} aria-hidden="true" />}
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>

            {pendingRoleChange && hasCustomPermissions && (
              <div className="um-role-banner" role="status">
                <span className="um-role-banner-text">
                  Switch role to <strong>{pendingRoleLabel}</strong>? Apply its default module permissions or keep your custom selections.
                </span>
                <div className="um-role-banner-actions">
                  <button
                    type="button"
                    className="um-mini-btn"
                    onClick={onKeepCustomWithPendingRole}
                  >
                    Keep Custom
                  </button>
                  <button
                    type="button"
                    className="um-mini-btn um-mini-btn--primary"
                    onClick={onApplyPendingRoleDefaults}
                  >
                    Apply Defaults
                  </button>
                </div>
              </div>
            )}

            {/* Module Access & Permissions */}
            <ModulePermissionsEditor
              catalog={moduleCatalog}
              loading={catalogLoading}
              selectedRole={formData.primaryRole}
              value={formData.modulePermissions}
              onChange={onPermissionsChange}
            />
          </div>

          <footer className="um-footer">
            <button
              type="button"
              className="um-btn um-btn--secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="um-btn um-btn--primary"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <Check size={14} strokeWidth={2.4} aria-hidden="true" />
                  <span>Create User</span>
                </>
              )}
            </button>
          </footer>
        </form>
      </div>

      <style jsx global>{`
        .um-backdrop {
          position: fixed;
          inset: 0;
          z-index: 1200;
          background-color: color-mix(in srgb, var(--pms-sidebar-bg) 54%, transparent);
          backdrop-filter: blur(2px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 18px 16px;
          overflow: hidden;
          animation: umFadeIn 0.16s ease-out;
        }

        .um-dialog {
          width: 100%;
          max-width: 780px;
          max-height: calc(100vh - 36px);
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          border-radius: 14px;
          box-shadow: 0 24px 60px -16px color-mix(in srgb, var(--pms-sidebar-bg) 32%, transparent);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          animation: umSlideIn 0.2s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .um-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 13px 18px;
          border-bottom: 1px solid var(--pms-border);
          flex-shrink: 0;
        }

        .um-header-left {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 0;
        }

        .um-header-icon {
          width: 34px;
          height: 34px;
          border-radius: 9px;
          background-color: color-mix(in srgb, var(--pms-primary) 11%, var(--pms-card-bg));
          color: var(--pms-primary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .um-header-text {
          min-width: 0;
        }

        .um-title {
          margin: 0;
          font-family: 'Poppins', sans-serif;
          font-size: 0.96rem;
          font-weight: 600;
          line-height: 1.25;
          color: var(--pms-text-main);
        }

        .um-subtitle {
          margin: 2px 0 0;
          font-size: 0.73rem;
          color: var(--pms-text-muted);
          line-height: 1.3;
        }

        .um-close-btn {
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
          transition: background-color 0.14s ease, color 0.14s ease;
        }

        .um-close-btn:hover:not(:disabled) {
          background-color: var(--pms-bg);
          color: var(--pms-text-main);
        }

        .um-form {
          display: flex;
          flex-direction: column;
          min-height: 0;
          flex: 1 1 auto;
        }

        .um-body {
          padding: 16px 18px;
          overflow-y: auto;
          flex: 1 1 auto;
          min-height: 0;
          scrollbar-width: thin;
        }

        .um-alert {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 12px;
          margin-bottom: 14px;
          border-radius: 9px;
          border: 1px solid color-mix(in srgb, var(--pms-danger) 28%, var(--pms-border));
          background-color: color-mix(in srgb, var(--pms-danger) 8%, var(--pms-card-bg));
          color: var(--pms-danger);
          font-size: 0.78rem;
          font-weight: 500;
        }

        .um-grid {
          display: grid;
          grid-template-columns: repeat(12, minmax(0, 1fr));
          gap: 12px;
        }

        .um-field {
          display: flex;
          flex-direction: column;
          gap: 5px;
          min-width: 0;
        }

        .um-span-6 { grid-column: span 6; }
        .um-span-12 { grid-column: span 12; }

        .um-label-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .um-label {
          font-size: 0.74rem;
          font-weight: 600;
          color: var(--pms-text-main);
          line-height: 1.25;
        }

        .um-req {
          color: var(--pms-danger);
        }

        .um-gen-btn {
          border: none;
          background: transparent;
          padding: 0;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 0.7rem;
          font-weight: 600;
          color: var(--pms-primary);
          cursor: pointer;
        }

        .um-gen-btn:hover {
          color: var(--pms-primary-hover);
          text-decoration: underline;
        }

        .um-input {
          width: 100%;
          height: 36px;
          padding: 0 11px;
          border-radius: 8px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          color: var(--pms-text-main);
          font-size: 0.81rem;
          outline: none;
          transition: border-color 0.14s ease, box-shadow 0.14s ease;
        }

        .um-input::placeholder {
          color: color-mix(in srgb, var(--pms-text-muted) 72%, transparent);
        }

        .um-input:focus {
          border-color: var(--pms-primary);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--pms-primary) 14%, transparent);
        }

        .um-password-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }

        .um-input--password {
          padding-right: 36px;
        }

        .um-eye-btn {
          position: absolute;
          right: 6px;
          width: 26px;
          height: 26px;
          border: none;
          border-radius: 6px;
          background: transparent;
          color: var(--pms-secondary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }

        .um-eye-btn:hover {
          color: var(--pms-text-main);
          background-color: var(--pms-bg);
        }

        .um-prop-hint {
          font-size: 0.68rem;
          color: var(--pms-text-muted);
        }

        .um-prop-hint-inline {
          font-weight: 400;
          color: var(--pms-text-muted);
        }

        .um-prop-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }

        .um-prop-chip {
          height: 28px;
          padding: 0 10px;
          border-radius: 999px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          color: var(--pms-text-main);
          font-size: 0.72rem;
          font-weight: 500;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          cursor: pointer;
          transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease;
        }

        .um-prop-chip.is-active {
          background-color: color-mix(in srgb, var(--pms-primary) 12%, var(--pms-card-bg));
          border-color: var(--pms-primary);
          color: var(--pms-primary);
          font-weight: 600;
        }

        .um-role-banner {
          margin-top: 12px;
          padding: 9px 12px;
          border-radius: 9px;
          border: 1px solid color-mix(in srgb, var(--pms-warning) 35%, var(--pms-border));
          background-color: color-mix(in srgb, var(--pms-warning) 12%, var(--pms-card-bg));
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
        }

        .um-role-banner-text {
          font-size: 0.74rem;
          color: var(--pms-text-main);
        }

        .um-role-banner-actions {
          display: inline-flex;
          gap: 6px;
        }

        .um-mini-btn {
          height: 26px;
          padding: 0 10px;
          border-radius: 6px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          color: var(--pms-text-main);
          font-size: 0.7rem;
          font-weight: 600;
          cursor: pointer;
        }

        .um-mini-btn--primary {
          border-color: var(--pms-primary);
          background-color: var(--pms-primary);
          color: var(--pms-card-bg);
        }

        .um-footer {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 8px;
          padding: 11px 18px;
          border-top: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          flex-shrink: 0;
        }

        .um-btn {
          height: 35px;
          padding: 0 15px;
          border-radius: 8px;
          font-size: 0.81rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          cursor: pointer;
          white-space: nowrap;
          transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease, opacity 0.14s ease;
        }

        .um-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .um-btn--secondary {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          color: var(--pms-secondary);
        }

        .um-btn--secondary:hover:not(:disabled) {
          border-color: var(--pms-text-main);
          color: var(--pms-text-main);
        }

        .um-btn--primary {
          background-color: var(--pms-primary);
          border: 1px solid var(--pms-primary);
          color: var(--pms-card-bg);
          padding: 0 18px;
        }

        .um-btn--primary:hover:not(:disabled) {
          background-color: var(--pms-primary-hover);
          border-color: var(--pms-primary-hover);
        }

        @keyframes umFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes umSlideIn {
          from { opacity: 0; transform: translateY(10px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        @media (max-width: 639.98px) {
          .um-backdrop {
            padding: 10px;
          }
          .um-dialog {
            max-height: calc(100vh - 20px);
          }
          .um-span-6 {
            grid-column: span 12;
          }
          .um-footer {
            flex-direction: column-reverse;
          }
          .um-btn {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );

  return createPortal(modalContent, document.body);
};
