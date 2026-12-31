'use client';

import React from 'react';
import {
  X,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Wand2,
  ExternalLink,
  ChevronDown,
  AlertTriangle,
  Info,
} from 'lucide-react';
import {
  OrganisationStatusBadge,
  type SubscriptionPlanSummary,
} from './OrganisationsTable';

export interface CreateOrgFormData {
  name: string;
  code: string;
  type: string;
  primaryContactName: string;
  contactEmail: string;
  contactPhone: string;
  adminPassword: string;
  address: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  subscriptionPlanId: string;
  maxProperties: number;
  maxUsers: number;
}

interface CreateOrganisationModalProps {
  isOpen: boolean;
  formData: CreateOrgFormData;
  plans: SubscriptionPlanSummary[];
  formError: string;
  submitting: boolean;
  showPassword: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onNameChange: (name: string) => void;
  onFieldChange: (patch: Partial<CreateOrgFormData>) => void;
  onGeneratePassword: () => void;
  onTogglePassword: () => void;
}

export const CreateOrganisationModal: React.FC<CreateOrganisationModalProps> = ({
  isOpen,
  formData,
  plans,
  formError,
  submitting,
  showPassword,
  onClose,
  onSubmit,
  onNameChange,
  onFieldChange,
  onGeneratePassword,
  onTogglePassword,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="om-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="om-create-title"
      onClick={e => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="om-dialog om-dialog--create">
        {/* Compact Light Header */}
        <header className="om-header">
          <div className="om-header-meta">
            <h2 id="om-create-title" className="om-title">
              Add New Subscriber Organisation
            </h2>
            <p className="om-subtitle">Provision tenant space and admin account</p>
          </div>
          <button
            type="button"
            className="om-close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            title="Close"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </header>

        <form onSubmit={onSubmit} className="om-form">
          <div className="om-body">
            {formError && (
              <div className="om-alert" role="alert">
                <AlertTriangle size={14} strokeWidth={2} aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            {/* Group 1: Organisation Identity */}
            <div className="om-group">
              <div className="om-group-label">Organisation Identity</div>
              <div className="om-grid">
                <div className="om-field om-span-8">
                  <label htmlFor="create-org-name" className="om-label">
                    Organisation Name <span className="om-req">*</span>
                  </label>
                  <input
                    id="create-org-name"
                    type="text"
                    className="om-input"
                    required
                    placeholder="e.g. Skyline Luxury Residences"
                    value={formData.name}
                    onChange={e => onNameChange(e.target.value)}
                  />
                </div>

                <div className="om-field om-span-4">
                  <label htmlFor="create-org-code" className="om-label">
                    Code (Uppercase) <span className="om-req">*</span>
                  </label>
                  <input
                    id="create-org-code"
                    type="text"
                    className="om-input om-input--mono"
                    required
                    placeholder="e.g. SKYLINE"
                    value={formData.code}
                    onChange={e => onFieldChange({ code: e.target.value.toUpperCase() })}
                  />
                </div>

                <div className="om-field om-span-4">
                  <label htmlFor="create-org-type" className="om-label">
                    Property Type
                  </label>
                  <div className="om-select-wrap">
                    <select
                      id="create-org-type"
                      className="om-input om-select"
                      value={formData.type}
                      onChange={e => onFieldChange({ type: e.target.value })}
                    >
                      <option value="RESIDENTIAL">Residential Society</option>
                      <option value="COMMERCIAL">Commercial Hub</option>
                      <option value="COWORKING">Co-working Space</option>
                      <option value="MIXED">Mixed-Use Project</option>
                    </select>
                    <ChevronDown size={14} strokeWidth={2} className="om-select-chevron" aria-hidden="true" />
                  </div>
                </div>

                <div className="om-field om-span-4">
                  <label htmlFor="create-org-city" className="om-label">
                    City
                  </label>
                  <input
                    id="create-org-city"
                    type="text"
                    className="om-input"
                    placeholder="e.g. Hyderabad"
                    value={formData.city}
                    onChange={e => onFieldChange({ city: e.target.value })}
                  />
                </div>

                <div className="om-field om-span-4">
                  <label htmlFor="create-org-state" className="om-label">
                    State
                  </label>
                  <input
                    id="create-org-state"
                    type="text"
                    className="om-input"
                    placeholder="e.g. Telangana"
                    value={formData.state}
                    onChange={e => onFieldChange({ state: e.target.value })}
                  />
                </div>
              </div>
            </div>

            {/* Group 2: Administrator Account & Contact */}
            <div className="om-group">
              <div className="om-group-label">Administrator Account &amp; Contact</div>
              <div className="om-grid">
                <div className="om-field om-span-6">
                  <label htmlFor="create-admin-name" className="om-label">
                    Admin Full Name <span className="om-req">*</span>
                  </label>
                  <input
                    id="create-admin-name"
                    type="text"
                    className="om-input"
                    required
                    placeholder="e.g. Ramesh Varma"
                    value={formData.primaryContactName}
                    onChange={e => onFieldChange({ primaryContactName: e.target.value })}
                  />
                </div>

                <div className="om-field om-span-6">
                  <label htmlFor="create-admin-phone" className="om-label">
                    Contact Phone
                  </label>
                  <input
                    id="create-admin-phone"
                    type="text"
                    className="om-input"
                    placeholder="+91 98765 43210"
                    value={formData.contactPhone}
                    onChange={e => onFieldChange({ contactPhone: e.target.value })}
                  />
                </div>

                <div className="om-field om-span-6">
                  <div className="om-label-row">
                    <label htmlFor="create-admin-email" className="om-label">
                      Admin Login Email <span className="om-req">*</span>
                    </label>
                  </div>
                  <input
                    id="create-admin-email"
                    type="email"
                    className="om-input"
                    required
                    placeholder="admin@organisation.com"
                    value={formData.contactEmail}
                    onChange={e => onFieldChange({ contactEmail: e.target.value })}
                  />
                </div>

                <div className="om-field om-span-6">
                  <div className="om-label-row">
                    <label htmlFor="create-admin-password" className="om-label">
                      Admin Login Password <span className="om-req">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={onGeneratePassword}
                      className="om-gen-btn"
                    >
                      <Wand2 size={12} strokeWidth={2} aria-hidden="true" />
                      <span>Generate</span>
                    </button>
                  </div>
                  <div className="om-pw-wrap">
                    <input
                      id="create-admin-password"
                      type={showPassword ? 'text' : 'password'}
                      className="om-input om-input--mono om-input--pw"
                      required
                      placeholder="Min 6 characters"
                      value={formData.adminPassword}
                      onChange={e => onFieldChange({ adminPassword: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={onTogglePassword}
                      className="om-pw-toggle"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={15} strokeWidth={1.9} /> : <Eye size={15} strokeWidth={1.9} />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Group 3: Subscription Plan & Limits */}
            <div className="om-group">
              <div className="om-group-label">Subscription Plan &amp; Limits</div>
              <div className="om-grid">
                <div className="om-field om-span-6">
                  <label htmlFor="create-org-plan" className="om-label">
                    Subscription Plan
                  </label>
                  <div className="om-select-wrap">
                    <select
                      id="create-org-plan"
                      className="om-input om-select"
                      value={formData.subscriptionPlanId}
                      onChange={e => onFieldChange({ subscriptionPlanId: e.target.value })}
                    >
                      <option value="">Standard Plan (Default)</option>
                      {plans.map(p => (
                        <option key={p._id} value={p._id}>
                          {p.planName} {p.monthlyPrice ? `(₹${p.monthlyPrice}/mo)` : ''}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={14} strokeWidth={2} className="om-select-chevron" aria-hidden="true" />
                  </div>
                </div>

                <div className="om-field om-span-3">
                  <label htmlFor="create-org-max-props" className="om-label">
                    Max Properties
                  </label>
                  <input
                    id="create-org-max-props"
                    type="number"
                    min={1}
                    max={1000}
                    className="om-input"
                    value={formData.maxProperties}
                    onChange={e => onFieldChange({ maxProperties: Number(e.target.value) })}
                  />
                </div>

                <div className="om-field om-span-3">
                  <label htmlFor="create-org-max-users" className="om-label">
                    Max Users
                  </label>
                  <input
                    id="create-org-max-users"
                    type="number"
                    min={5}
                    max={10000}
                    className="om-input"
                    value={formData.maxUsers}
                    onChange={e => onFieldChange({ maxUsers: Number(e.target.value) })}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Compact Fixed Footer */}
          <footer className="om-footer">
            <button
              type="button"
              className="om-btn om-btn--secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="om-btn om-btn--primary"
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
                  <span>Create Organisation</span>
                </>
              )}
            </button>
          </footer>
        </form>
      </div>

      <style jsx global>{OM_STYLES}</style>
    </div>
  );
};

export interface CreatedOrgCredentials {
  orgName: string;
  orgCode: string;
  adminEmail: string;
  adminPassword: string;
  loginUrl: string;
}

interface OrganisationSuccessModalProps {
  credentials: CreatedOrgCredentials | null;
  copiedKey: string | null;
  showPassword: boolean;
  onTogglePassword: () => void;
  onCopy: (text: string, key: string) => void;
  onCopyAll: () => void;
  onClose: () => void;
}

export const OrganisationSuccessModal: React.FC<OrganisationSuccessModalProps> = ({
  credentials,
  copiedKey,
  showPassword,
  onTogglePassword,
  onCopy,
  onCopyAll,
  onClose,
}) => {
  if (!credentials) return null;

  return (
    <div
      className="om-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="om-success-title"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="om-dialog om-dialog--success">
        {/* Compact Light Header */}
        <header className="om-header">
          <div className="om-header-main">
            <span className="om-success-mark" aria-hidden="true">
              <CheckCircle2 size={16} strokeWidth={2.2} />
            </span>
            <div className="om-header-meta">
              <h2 id="om-success-title" className="om-title">
                Organisation Created
              </h2>
              <p className="om-subtitle">Tenant space and admin credentials ready</p>
            </div>
          </div>
          <button
            type="button"
            className="om-close"
            onClick={onClose}
            aria-label="Close modal"
            title="Close"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </header>

        <div className="om-body om-body--compact">
          {/* Compact Identity Row */}
          <div className="om-org-strip">
            <div className="om-org-strip-left">
              <span className="om-org-name">{credentials.orgName}</span>
              <span className="om-code-pill">CODE: {credentials.orgCode}</span>
            </div>
            <OrganisationStatusBadge status="ACTIVE" />
          </div>

          {/* Clean Unified Credentials Table-Card */}
          <div className="om-cred-card">
            <div className="om-cred-row">
              <span className="om-cred-key">Login Portal</span>
              <a
                href={credentials.loginUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="om-cred-val om-cred-link"
              >
                <span>{credentials.loginUrl}</span>
                <ExternalLink size={12} strokeWidth={2} aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => onCopy(credentials.loginUrl, 'url')}
                className={`om-copy-btn ${copiedKey === 'url' ? 'is-copied' : ''}`}
                title="Copy login portal URL"
              >
                {copiedKey === 'url' ? <Check size={12} strokeWidth={2.4} /> : <Copy size={12} strokeWidth={2} />}
                <span>{copiedKey === 'url' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <div className="om-cred-row">
              <span className="om-cred-key">Admin Email</span>
              <span className="om-cred-val om-cred-mono">{credentials.adminEmail}</span>
              <button
                type="button"
                onClick={() => onCopy(credentials.adminEmail, 'email')}
                className={`om-copy-btn ${copiedKey === 'email' ? 'is-copied' : ''}`}
                title="Copy admin email"
              >
                {copiedKey === 'email' ? <Check size={12} strokeWidth={2.4} /> : <Copy size={12} strokeWidth={2} />}
                <span>{copiedKey === 'email' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <div className="om-cred-row">
              <span className="om-cred-key">Admin Password</span>
              <div className="om-cred-pw">
                <span className="om-cred-val om-cred-mono om-cred-secret">
                  {showPassword ? credentials.adminPassword : '••••••••••••'}
                </span>
                <button
                  type="button"
                  onClick={onTogglePassword}
                  className="om-eye-btn"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={14} strokeWidth={1.9} /> : <Eye size={14} strokeWidth={1.9} />}
                </button>
              </div>
              <button
                type="button"
                onClick={() => onCopy(credentials.adminPassword, 'password')}
                className={`om-copy-btn ${copiedKey === 'password' ? 'is-copied' : ''}`}
                title="Copy admin password"
              >
                {copiedKey === 'password' ? <Check size={12} strokeWidth={2.4} /> : <Copy size={12} strokeWidth={2} />}
                <span>{copiedKey === 'password' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <div className="om-note">
            <Info size={13} strokeWidth={2} className="om-note-icon" aria-hidden="true" />
            <span>Share these credentials with the owner to sign in immediately at <strong>/login</strong>.</span>
          </div>
        </div>

        {/* Compact Fixed Footer */}
        <footer className="om-footer">
          <button
            type="button"
            className="om-btn om-btn--secondary"
            onClick={onClose}
          >
            Done
          </button>
          <button
            type="button"
            onClick={onCopyAll}
            className={`om-btn ${copiedKey === 'all' ? 'om-btn--success' : 'om-btn--primary'}`}
          >
            {copiedKey === 'all' ? (
              <>
                <Check size={14} strokeWidth={2.4} aria-hidden="true" />
                <span>All Copied</span>
              </>
            ) : (
              <>
                <Copy size={14} strokeWidth={2} aria-hidden="true" />
                <span>Copy All Credentials</span>
              </>
            )}
          </button>
        </footer>
      </div>

      <style jsx global>{OM_STYLES}</style>
    </div>
  );
};

const OM_STYLES = `
  .om-backdrop {
    position: fixed;
    inset: 0;
    width: 100vw;
    height: 100vh;
    height: 100dvh;
    z-index: 1085;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: clamp(0.75rem, 2.5vw, 1.25rem);
    background-color: color-mix(in srgb, var(--pms-sidebar-bg) 62%, transparent);
    backdrop-filter: blur(5px);
    overflow: hidden;
    animation: omFade 0.15s ease-out;
  }

  .om-dialog {
    width: 100%;
    max-height: calc(100dvh - 2rem);
    display: flex;
    flex-direction: column;
    background-color: var(--pms-card-bg);
    border: 1px solid var(--pms-border);
    border-radius: 14px;
    overflow: hidden;
    box-shadow: 0 22px 50px -14px color-mix(in srgb, var(--pms-sidebar-bg) 34%, transparent);
    animation: omSlide 0.18s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .om-dialog--create { max-width: 680px; }
  .om-dialog--success { max-width: 520px; }

  /* Compact Light Header */
  .om-header {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 18px;
    background-color: var(--pms-card-bg);
    border-bottom: 1px solid var(--pms-border);
  }

  .om-header-main {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .om-header-meta { min-width: 0; }

  .om-title {
    margin: 0;
    font-family: 'Poppins', sans-serif;
    font-size: 0.96rem;
    font-weight: 600;
    line-height: 1.25;
    color: var(--pms-text-main);
    letter-spacing: -0.01em;
  }

  .om-subtitle {
    margin: 1px 0 0;
    font-size: 0.74rem;
    line-height: 1.3;
    color: var(--pms-text-muted);
  }

  .om-success-mark {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background-color: color-mix(in srgb, var(--pms-success) 13%, var(--pms-card-bg));
    color: var(--pms-success);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .om-close {
    width: 28px;
    height: 28px;
    border-radius: 7px;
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

  .om-close:hover:not(:disabled) {
    background-color: var(--pms-bg);
    border-color: var(--pms-border);
    color: var(--pms-text-main);
  }

  .om-form {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
    overflow: hidden;
  }

  .om-body {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    scroll-behavior: smooth;
    padding: 14px 18px 16px;
    scrollbar-width: thin;
    scrollbar-color: var(--pms-border) transparent;
  }

  .om-body::-webkit-scrollbar { width: 4px; }
  .om-body::-webkit-scrollbar-thumb { background-color: var(--pms-border); border-radius: 999px; }

  .om-body--compact {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .om-alert {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 8px 11px;
    margin-bottom: 12px;
    border-radius: 8px;
    border: 1px solid color-mix(in srgb, var(--pms-danger) 28%, var(--pms-border));
    background-color: color-mix(in srgb, var(--pms-danger) 8%, var(--pms-card-bg));
    color: var(--pms-danger);
    font-size: 0.78rem;
    font-weight: 500;
  }

  .om-group {
    margin-bottom: 14px;
  }

  .om-group:last-child { margin-bottom: 0; }

  .om-group-label {
    font-size: 0.67rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--pms-text-muted);
    margin-bottom: 8px;
  }

  .om-grid {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 10px 12px;
    align-items: start;
  }

  .om-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .om-span-3 { grid-column: span 3; }
  .om-span-4 { grid-column: span 4; }
  .om-span-6 { grid-column: span 6; }
  .om-span-8 { grid-column: span 8; }

  .om-label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 16px;
  }

  .om-label {
    margin: 0;
    font-size: 0.74rem;
    font-weight: 600;
    line-height: 1.2;
    color: var(--pms-text-main);
  }

  .om-req { color: var(--pms-danger); }

  .om-gen-btn {
    border: none;
    background: transparent;
    padding: 0;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 0.71rem;
    font-weight: 600;
    color: var(--pms-primary);
    cursor: pointer;
    transition: color 0.14s ease;
  }

  .om-gen-btn:hover { color: var(--pms-primary-hover); }

  .om-input {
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

  .om-input:focus {
    border-color: var(--pms-primary);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--pms-primary) 12%, transparent);
  }

  .om-input--mono { font-family: monospace; }
  .om-input--pw { padding-right: 36px; }

  .om-select-wrap {
    position: relative;
    display: flex;
    align-items: center;
  }

  .om-select {
    appearance: none;
    -webkit-appearance: none;
    padding-right: 28px;
    cursor: pointer;
  }

  .om-select-chevron {
    position: absolute;
    right: 10px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--pms-text-muted);
    pointer-events: none;
  }

  .om-pw-wrap { position: relative; }

  .om-pw-toggle {
    position: absolute;
    right: 6px;
    top: 50%;
    transform: translateY(-50%);
    width: 26px;
    height: 26px;
    border: none;
    background: transparent;
    color: var(--pms-secondary);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }

  .om-pw-toggle:hover { color: var(--pms-text-main); }

  /* Success Screen Specific */
  .om-org-strip {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 9px;
    background-color: var(--pms-bg);
    border: 1px solid var(--pms-border);
  }

  .om-org-strip-left {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    min-width: 0;
  }

  .om-org-name {
    font-size: 0.86rem;
    font-weight: 600;
    color: var(--pms-text-main);
  }

  .om-code-pill {
    padding: 2px 6px;
    border-radius: 5px;
    border: 1px solid var(--pms-border);
    background-color: var(--pms-card-bg);
    color: var(--pms-secondary);
    font-family: monospace;
    font-size: 0.65rem;
    font-weight: 600;
  }

  .om-cred-card {
    border: 1px solid var(--pms-border);
    border-radius: 10px;
    overflow: hidden;
    background-color: var(--pms-card-bg);
  }

  .om-cred-row {
    display: grid;
    grid-template-columns: 108px minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border-bottom: 1px solid var(--pms-border);
  }

  .om-cred-row:last-child { border-bottom: none; }

  .om-cred-key {
    font-size: 0.72rem;
    font-weight: 600;
    color: var(--pms-text-muted);
    white-space: nowrap;
  }

  .om-cred-val {
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--pms-text-main);
    min-width: 0;
    word-break: break-word;
  }

  .om-cred-mono { font-family: monospace; }
  .om-cred-secret { color: var(--pms-success); }

  .om-cred-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--pms-primary);
    text-decoration: none;
    overflow-wrap: anywhere;
  }

  .om-cred-link:hover { color: var(--pms-primary-hover); text-decoration: underline; }

  .om-cred-pw {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .om-eye-btn {
    border: none;
    background: transparent;
    padding: 2px;
    color: var(--pms-secondary);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
  }

  .om-eye-btn:hover { color: var(--pms-text-main); }

  .om-copy-btn {
    height: 28px;
    padding: 0 9px;
    border-radius: 7px;
    border: 1px solid var(--pms-border);
    background-color: var(--pms-card-bg);
    color: var(--pms-secondary);
    font-size: 0.72rem;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    cursor: pointer;
    white-space: nowrap;
    transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
  }

  .om-copy-btn:hover {
    background-color: var(--pms-bg);
    border-color: var(--pms-secondary);
    color: var(--pms-text-main);
  }

  .om-copy-btn.is-copied {
    background-color: color-mix(in srgb, var(--pms-success) 12%, var(--pms-card-bg));
    border-color: color-mix(in srgb, var(--pms-success) 40%, var(--pms-border));
    color: var(--pms-success);
  }

  .om-note {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 8px 10px;
    border-radius: 8px;
    background-color: color-mix(in srgb, var(--pms-primary) 6%, var(--pms-card-bg));
    border: 1px solid color-mix(in srgb, var(--pms-primary) 18%, var(--pms-border));
    font-size: 0.74rem;
    color: var(--pms-secondary);
    line-height: 1.4;
  }

  .om-note strong { color: var(--pms-text-main); }
  .om-note-icon { color: var(--pms-primary); flex-shrink: 0; }

  /* Compact Fixed Footer */
  .om-footer {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    padding: 10px 18px;
    background-color: var(--pms-bg);
    border-top: 1px solid var(--pms-border);
  }

  .om-btn {
    height: 34px;
    padding: 0 14px;
    border-radius: 8px;
    font-size: 0.8rem;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    cursor: pointer;
    white-space: nowrap;
    transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease, opacity 0.14s ease;
  }

  .om-btn:disabled { opacity: 0.6; cursor: not-allowed; }

  .om-btn--secondary {
    background-color: var(--pms-card-bg);
    border: 1px solid var(--pms-border);
    color: var(--pms-secondary);
  }

  .om-btn--secondary:hover:not(:disabled) {
    border-color: var(--pms-secondary);
    color: var(--pms-text-main);
  }

  .om-btn--primary {
    background-color: var(--pms-primary);
    border: 1px solid var(--pms-primary);
    color: var(--pms-card-bg);
  }

  .om-btn--primary:hover:not(:disabled) {
    background-color: var(--pms-primary-hover);
    border-color: var(--pms-primary-hover);
  }

  .om-btn--success {
    background-color: var(--pms-success);
    border: 1px solid var(--pms-success);
    color: var(--pms-card-bg);
  }

  @keyframes omFade {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes omSlide {
    from { opacity: 0; transform: translateY(8px) scale(0.985); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }

  @media (max-width: 639.98px) {
    .om-header { padding: 11px 14px; }
    .om-body { padding: 14px; }
    .om-footer { padding: 10px 14px; }
    .om-span-3, .om-span-4, .om-span-6, .om-span-8 { grid-column: span 12; }

    .om-cred-row {
      grid-template-columns: 1fr auto;
      gap: 4px 10px;
    }

    .om-cred-key {
      grid-column: span 2;
      font-size: 0.66rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .om-btn { flex: 1 1 auto; }
  }
`;
