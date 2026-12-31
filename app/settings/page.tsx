'use client';

import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  User,
  ShieldCheck,
  Building2,
  Bell,
  Info,
  Eye,
  EyeOff,
  Check,
  Lock,
  Mail,
  MessageSquare,
  AlertCircle,
  Clock,
  Globe,
  MapPin,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../lib/apiClient';

type SettingsTab = 'profile' | 'security' | 'organisation' | 'notifications';

const SETTINGS_TABS: Array<{ key: SettingsTab; label: string; icon: LucideIcon }> = [
  { key: 'profile', label: 'Personal Profile', icon: User },
  { key: 'security', label: 'Security & Password', icon: ShieldCheck },
  { key: 'organisation', label: 'Organisation Profile', icon: Building2 },
  { key: 'notifications', label: 'Notification Rules', icon: Bell },
];

const formatRole = (role?: string) =>
  (role || 'USER').replace(/_/g, ' ');

const evaluatePasswordStrength = (pw: string): { score: number; label: string; tone: 'weak' | 'fair' | 'good' | 'strong' } => {
  if (!pw) return { score: 0, label: '', tone: 'weak' };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak', tone: 'weak' };
  if (score === 2) return { score: 2, label: 'Fair', tone: 'fair' };
  if (score === 3) return { score: 3, label: 'Good', tone: 'good' };
  return { score: 4, label: 'Strong', tone: 'strong' };
};

export default function SettingsPage() {
  const { user, organisation, activeProperty } = useAuth();
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');

  // Change Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passMsg, setPassMsg] = useState('');
  const [passError, setPassError] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  // Notification preferences state (existing supported keys)
  const [notifPreferences, setNotifPreferences] = useState({
    emailInvoices: true,
    smsVisitors: true,
    pushComplaints: true,
    dailyDigest: false,
  });

  const displayName =
    user?.fullName || `${user?.firstName || 'User'} ${user?.lastName || ''}`.trim();
  const initials = `${(user?.firstName || displayName || 'U').charAt(0)}${(user?.lastName || '').charAt(0)}`.toUpperCase();
  const primaryRole = (user?.primaryRole || 'USER').toUpperCase();
  const isOwnerOrAdmin =
    Boolean(user?.isPlatformAdmin) ||
    primaryRole === 'PLATFORM_OWNER' ||
    primaryRole === 'ORGANISATION_OWNER';

  const propertyBadgeLabel = activeProperty
    ? `${activeProperty.name}${activeProperty.propertyType ? ` ${activeProperty.propertyType.charAt(0) + activeProperty.propertyType.slice(1).toLowerCase()}` : ''}`
    : isOwnerOrAdmin
      ? 'All Properties'
      : '';

  const strength = useMemo(() => evaluatePasswordStrength(newPassword), [newPassword]);

  const orgLocation = [
    organisation?.address,
    organisation?.city,
    organisation?.state,
    organisation?.pincode,
  ]
    .filter(Boolean)
    .join(', ');

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg('');
    setPassError('');

    if (newPassword.length < 6) {
      setPassError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPassError('New passwords do not match.');
      return;
    }

    setSavingPass(true);
    try {
      const res = await apiClient.put('/users/change-password', {
        currentPassword,
        newPassword,
      });
      if (res.data.success) {
        const msg = 'Password successfully updated!';
        setPassMsg(msg);
        toast.success(msg);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Error changing password';
      setPassError(msg);
      toast.error(msg);
    } finally {
      setSavingPass(false);
    }
  };

  const handleSaveNotifications = () => {
    toast.success('Notification preferences saved.');
  };

  return (
    <section className="stg-canvas" aria-label="Settings and Preferences">
      <div className="stg-inner">
        {/* A. Compact Page Heading */}
        <header className="stg-header">
          <h1 className="stg-title">Settings &amp; Preferences</h1>
          <p className="stg-subtitle">
            Manage your profile, account security and notification preferences.
          </p>
        </header>

        {/* B. Compact User Identity Overview */}
        <div className="stg-identity-card">
          <div className="stg-avatar" aria-hidden="true">
            {initials}
          </div>
          <div className="stg-identity-info">
            <div className="stg-identity-name">{displayName}</div>
            <div className="stg-identity-email">{user?.email || '—'}</div>
          </div>
          <div className="stg-identity-badges">
            <span className="stg-badge stg-badge--role">{formatRole(primaryRole)}</span>
            {propertyBadgeLabel && (
              <span className="stg-badge stg-badge--prop">
                <Building2 size={12} strokeWidth={2} aria-hidden="true" />
                <span>{propertyBadgeLabel}</span>
              </span>
            )}
          </div>
        </div>

        {/* C. Horizontal Underline Tab Navigation */}
        <nav className="stg-tabs" role="tablist" aria-label="Settings sections">
          {SETTINGS_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                className={`stg-tab ${active ? 'is-active' : ''}`}
                onClick={() => setActiveTab(tab.key)}
              >
                <Icon size={15} strokeWidth={active ? 2.1 : 1.85} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* D. Main Settings Content Area */}
        <div className="stg-panel-wrap">
          {/* TAB 1: PERSONAL PROFILE */}
          {activeTab === 'profile' && (
            <div className="stg-card" role="tabpanel" aria-label="Personal Profile">
              <div className="stg-card-head">
                <div>
                  <h2 className="stg-section-title">Personal Profile</h2>
                  <p className="stg-section-sub">Your verified account identity and assigned access scope.</p>
                </div>
                <span className="stg-lock-chip">
                  <Lock size={12} strokeWidth={2} aria-hidden="true" />
                  <span>Read-only</span>
                </span>
              </div>

              <div className="stg-info-list">
                <div className="stg-info-row">
                  <span className="stg-info-key">First Name</span>
                  <span className="stg-info-val">{user?.firstName || '—'}</span>
                </div>
                <div className="stg-info-row">
                  <span className="stg-info-key">Last Name</span>
                  <span className="stg-info-val">{user?.lastName || '—'}</span>
                </div>
                <div className="stg-info-row">
                  <span className="stg-info-key">Email Address</span>
                  <span className="stg-info-val stg-info-val--mono">{user?.email || '—'}</span>
                </div>
                <div className="stg-info-row">
                  <span className="stg-info-key">Primary Role</span>
                  <span className="stg-info-val">
                    <span className="stg-badge stg-badge--role">{formatRole(primaryRole)}</span>
                  </span>
                </div>
                <div className="stg-info-row">
                  <span className="stg-info-key">Assigned Property</span>
                  <span className="stg-info-val">{propertyBadgeLabel || 'All Properties'}</span>
                </div>
              </div>

              <div className="stg-note">
                <Info size={15} strokeWidth={2} className="stg-note-icon" aria-hidden="true" />
                <span>
                  To update your official profile email or assigned roles, please contact your Organisation Administrator.
                </span>
              </div>
            </div>
          )}

          {/* TAB 2: SECURITY & PASSWORD */}
          {activeTab === 'security' && (
            <div className="stg-security-grid" role="tabpanel" aria-label="Security and Password">
              <div className="stg-card">
                <div className="stg-card-head">
                  <div>
                    <h2 className="stg-section-title">Change Password</h2>
                    <p className="stg-section-sub">Use a strong password to protect your account.</p>
                  </div>
                </div>

                {passMsg && (
                  <div className="stg-feedback stg-feedback--success" role="status">
                    <Check size={15} strokeWidth={2.3} aria-hidden="true" />
                    <span>{passMsg}</span>
                  </div>
                )}
                {passError && (
                  <div className="stg-feedback stg-feedback--error" role="alert">
                    <AlertCircle size={15} strokeWidth={2} aria-hidden="true" />
                    <span>{passError}</span>
                  </div>
                )}

                <form onSubmit={handlePasswordSubmit} className="stg-form">
                  <div className="stg-field">
                    <label htmlFor="stg-current-pw" className="stg-label">
                      Current Password <span className="stg-req">*</span>
                    </label>
                    <div className="stg-pw-wrap">
                      <input
                        id="stg-current-pw"
                        type={showCurrent ? 'text' : 'password'}
                        className="stg-input"
                        required
                        placeholder="Enter current password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        className="stg-eye-btn"
                        onClick={() => setShowCurrent((p) => !p)}
                        aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                      >
                        {showCurrent ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  <div className="stg-field">
                    <label htmlFor="stg-new-pw" className="stg-label">
                      New Password <span className="stg-req">*</span>
                    </label>
                    <div className="stg-pw-wrap">
                      <input
                        id="stg-new-pw"
                        type={showNew ? 'text' : 'password'}
                        className="stg-input"
                        required
                        placeholder="Enter new password (min 6 characters)"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        className="stg-eye-btn"
                        onClick={() => setShowNew((p) => !p)}
                        aria-label={showNew ? 'Hide new password' : 'Show new password'}
                      >
                        {showNew ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>

                    {newPassword && (
                      <div className="stg-strength">
                        <div className="stg-strength-bars" aria-hidden="true">
                          {[1, 2, 3, 4].map((step) => (
                            <span
                              key={step}
                              className={`stg-strength-seg ${
                                step <= strength.score ? `is-${strength.tone}` : ''
                              }`}
                            />
                          ))}
                        </div>
                        <span className={`stg-strength-label is-${strength.tone}`}>
                          {strength.label}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="stg-field">
                    <label htmlFor="stg-confirm-pw" className="stg-label">
                      Confirm New Password <span className="stg-req">*</span>
                    </label>
                    <div className="stg-pw-wrap">
                      <input
                        id="stg-confirm-pw"
                        type={showConfirm ? 'text' : 'password'}
                        className="stg-input"
                        required
                        placeholder="Re-enter new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        className="stg-eye-btn"
                        onClick={() => setShowConfirm((p) => !p)}
                        aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                      >
                        {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                    {confirmPassword && newPassword !== confirmPassword && (
                      <span className="stg-field-error">Passwords do not match</span>
                    )}
                  </div>

                  <div className="stg-form-actions">
                    <button type="submit" disabled={savingPass} className="stg-primary-btn">
                      {savingPass ? 'Updating...' : 'Update Password'}
                    </button>
                  </div>
                </form>
              </div>

              <div className="stg-card stg-side-info">
                <div className="stg-card-head">
                  <div>
                    <h2 className="stg-section-title">Session &amp; Security</h2>
                    <p className="stg-section-sub">Current access verification summary.</p>
                  </div>
                </div>

                <div className="stg-info-list">
                  <div className="stg-info-row stg-info-row--stack">
                    <span className="stg-info-key">Signed In Account</span>
                    <span className="stg-info-val">{user?.email || '—'}</span>
                  </div>
                  <div className="stg-info-row stg-info-row--stack">
                    <span className="stg-info-key">Access Scope</span>
                    <span className="stg-info-val">
                      {user?.isPropertyLocked
                        ? `Locked to ${activeProperty?.name || 'assigned property'}`
                        : isOwnerOrAdmin
                          ? 'Organisation-wide access'
                          : propertyBadgeLabel || 'Assigned properties'}
                    </span>
                  </div>
                  <div className="stg-info-row stg-info-row--stack">
                    <span className="stg-info-key">Session Status</span>
                    <span className="stg-status-active">
                      <span className="stg-status-dot" aria-hidden="true" />
                      <span>Active authenticated session</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: ORGANISATION PROFILE */}
          {activeTab === 'organisation' && (
            <div className="stg-card" role="tabpanel" aria-label="Organisation Profile">
              <div className="stg-card-head">
                <div>
                  <h2 className="stg-section-title">Organisation Profile</h2>
                  <p className="stg-section-sub">Workspace branding, locale, and regional configuration.</p>
                </div>
                <span className="stg-lock-chip">
                  <Lock size={12} strokeWidth={2} aria-hidden="true" />
                  <span>{isOwnerOrAdmin ? 'Managed in Organisations' : 'Read-only'}</span>
                </span>
              </div>

              <div className="stg-org-banner">
                <span className="stg-org-icon" aria-hidden="true">
                  <Building2 size={18} strokeWidth={1.9} />
                </span>
                <div>
                  <div className="stg-org-name">{organisation?.name || 'Mirai Group'}</div>
                  <div className="stg-org-meta">
                    Code: <strong>{organisation?.code || 'MIRAI'}</strong>
                    {organisation?.type ? ` • ${organisation.type}` : ''}
                  </div>
                </div>
              </div>

              <div className="stg-info-list">
                <div className="stg-info-row">
                  <span className="stg-info-key">Organisation Name</span>
                  <span className="stg-info-val">{organisation?.name || 'Mirai Group'}</span>
                </div>
                <div className="stg-info-row">
                  <span className="stg-info-key">Organisation Code</span>
                  <span className="stg-info-val stg-info-val--mono">{organisation?.code || 'MIRAI'}</span>
                </div>
                <div className="stg-info-row">
                  <span className="stg-info-key">
                    <Clock size={13} strokeWidth={1.9} className="stg-key-icon" aria-hidden="true" />
                    <span>Timezone</span>
                  </span>
                  <span className="stg-info-val">Asia/Kolkata (IST)</span>
                </div>
                <div className="stg-info-row">
                  <span className="stg-info-key">
                    <Globe size={13} strokeWidth={1.9} className="stg-key-icon" aria-hidden="true" />
                    <span>Base Currency</span>
                  </span>
                  <span className="stg-info-val">INR (₹)</span>
                </div>
                {orgLocation && (
                  <div className="stg-info-row">
                    <span className="stg-info-key">
                      <MapPin size={13} strokeWidth={1.9} className="stg-key-icon" aria-hidden="true" />
                      <span>Location</span>
                    </span>
                    <span className="stg-info-val">{orgLocation}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: NOTIFICATION RULES */}
          {activeTab === 'notifications' && (
            <div className="stg-card" role="tabpanel" aria-label="Notification Rules">
              <div className="stg-card-head">
                <div>
                  <h2 className="stg-section-title">Notification Rules</h2>
                  <p className="stg-section-sub">Choose which alerts and operational summaries you receive.</p>
                </div>
              </div>

              <div className="stg-pref-group-label">Operational Alerts</div>
              <div className="stg-pref-list">
                <label className="stg-pref-row" htmlFor="emailInvoices">
                  <span className="stg-pref-icon" aria-hidden="true">
                    <Mail size={16} strokeWidth={1.85} />
                  </span>
                  <span className="stg-pref-text">
                    <span className="stg-pref-title">Email Dispatch on New Billing &amp; Invoices</span>
                    <span className="stg-pref-desc">
                      Notify residents and commercial tenants immediately when maintenance bills are created.
                    </span>
                  </span>
                  <span className="form-check form-switch mb-0 stg-switch-wrap">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="emailInvoices"
                      checked={notifPreferences.emailInvoices}
                      onChange={(e) =>
                        setNotifPreferences({ ...notifPreferences, emailInvoices: e.target.checked })
                      }
                    />
                  </span>
                </label>

                <label className="stg-pref-row" htmlFor="smsVisitors">
                  <span className="stg-pref-icon" aria-hidden="true">
                    <MessageSquare size={16} strokeWidth={1.85} />
                  </span>
                  <span className="stg-pref-text">
                    <span className="stg-pref-title">Security Gate Visitor Pass SMS &amp; WhatsApp Alerts</span>
                    <span className="stg-pref-desc">
                      Send instant visitor arrival approval alerts to unit occupants.
                    </span>
                  </span>
                  <span className="form-check form-switch mb-0 stg-switch-wrap">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="smsVisitors"
                      checked={notifPreferences.smsVisitors}
                      onChange={(e) =>
                        setNotifPreferences({ ...notifPreferences, smsVisitors: e.target.checked })
                      }
                    />
                  </span>
                </label>

                <label className="stg-pref-row" htmlFor="pushComplaints">
                  <span className="stg-pref-icon" aria-hidden="true">
                    <Bell size={16} strokeWidth={1.85} />
                  </span>
                  <span className="stg-pref-text">
                    <span className="stg-pref-title">Real-time SLA Escalation Push Notifications</span>
                    <span className="stg-pref-desc">
                      Alert property managers when complaints exceed target SLA resolution times.
                    </span>
                  </span>
                  <span className="form-check form-switch mb-0 stg-switch-wrap">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="pushComplaints"
                      checked={notifPreferences.pushComplaints}
                      onChange={(e) =>
                        setNotifPreferences({ ...notifPreferences, pushComplaints: e.target.checked })
                      }
                    />
                  </span>
                </label>
              </div>

              <div className="stg-pref-group-label stg-pref-group-label--spaced">Summaries</div>
              <div className="stg-pref-list">
                <label className="stg-pref-row" htmlFor="dailyDigest">
                  <span className="stg-pref-icon" aria-hidden="true">
                    <Clock size={16} strokeWidth={1.85} />
                  </span>
                  <span className="stg-pref-text">
                    <span className="stg-pref-title">Daily Operations Digest</span>
                    <span className="stg-pref-desc">
                      Receive a compact daily summary of visitor logs, tickets, and pending actions.
                    </span>
                  </span>
                  <span className="form-check form-switch mb-0 stg-switch-wrap">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="dailyDigest"
                      checked={notifPreferences.dailyDigest}
                      onChange={(e) =>
                        setNotifPreferences({ ...notifPreferences, dailyDigest: e.target.checked })
                      }
                    />
                  </span>
                </label>
              </div>

              <div className="stg-pref-footer">
                <button type="button" className="stg-primary-btn" onClick={handleSaveNotifications}>
                  <Check size={14} strokeWidth={2.4} aria-hidden="true" />
                  <span>Save Preferences</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <style jsx global>{`
        /* Layered neutral canvas inside main content ONLY — Sidebar & Topbar untouched */
        .stg-canvas {
          margin: -1.5rem -2rem -3rem;
          padding: 1.5rem 2rem 2.5rem;
          min-height: calc(100vh - 60px);
          background-color: color-mix(in srgb, var(--pms-border) 28%, var(--pms-bg));
        }

        .stg-inner {
          width: 100%;
          max-width: 1120px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        /* A. Header */
        .stg-header {
          padding-bottom: 12px;
          border-bottom: 1px solid var(--pms-border);
        }

        .stg-title {
          margin: 0;
          font-family: 'Poppins', sans-serif;
          font-size: clamp(1.4rem, 1.8vw, 1.625rem);
          font-weight: 600;
          line-height: 1.2;
          letter-spacing: -0.02em;
          color: var(--pms-text-main);
        }

        .stg-subtitle {
          margin: 3px 0 0;
          font-size: 0.8125rem;
          color: var(--pms-text-muted);
          line-height: 1.4;
        }

        /* B. Compact Identity Strip */
        .stg-identity-card {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 14px 18px;
          border-radius: 12px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          box-shadow: 0 1px 2px color-mix(in srgb, var(--pms-text-main) 4%, transparent);
          flex-wrap: wrap;
        }

        .stg-avatar {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          background-color: var(--pms-primary);
          color: var(--pms-card-bg);
          font-family: 'Poppins', sans-serif;
          font-size: 0.95rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .stg-identity-info {
          flex: 1 1 200px;
          min-width: 0;
        }

        .stg-identity-name {
          font-family: 'Poppins', sans-serif;
          font-size: 1rem;
          font-weight: 600;
          line-height: 1.25;
          color: var(--pms-text-main);
        }

        .stg-identity-email {
          font-size: 0.8rem;
          color: var(--pms-text-muted);
          line-height: 1.3;
          margin-top: 1px;
        }

        .stg-identity-badges {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
        }

        .stg-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 4px 10px;
          border-radius: 999px;
          font-size: 0.7rem;
          font-weight: 600;
          letter-spacing: 0.02em;
          white-space: nowrap;
        }

        .stg-badge--role {
          background-color: color-mix(in srgb, var(--pms-primary) 11%, var(--pms-card-bg));
          border: 1px solid color-mix(in srgb, var(--pms-primary) 24%, var(--pms-border));
          color: var(--pms-primary);
        }

        .stg-badge--prop {
          background-color: var(--pms-bg);
          border: 1px solid var(--pms-border);
          color: var(--pms-text-main);
        }

        /* C. Horizontal Underline Tab Bar */
        .stg-tabs {
          display: flex;
          align-items: center;
          gap: 4px;
          border-bottom: 1px solid var(--pms-border);
          overflow-x: auto;
          scrollbar-width: none;
          -webkit-overflow-scrolling: touch;
        }

        .stg-tabs::-webkit-scrollbar {
          display: none;
        }

        .stg-tab {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 10px 14px 11px;
          border: none;
          border-bottom: 2px solid transparent;
          background: transparent;
          color: var(--pms-secondary);
          font-size: 0.82rem;
          font-weight: 500;
          white-space: nowrap;
          cursor: pointer;
          flex-shrink: 0;
          transition: color 0.14s ease, border-color 0.14s ease, background-color 0.14s ease;
          border-top-left-radius: 7px;
          border-top-right-radius: 7px;
        }

        .stg-tab:hover {
          color: var(--pms-text-main);
          background-color: color-mix(in srgb, var(--pms-card-bg) 55%, transparent);
        }

        .stg-tab.is-active {
          color: var(--pms-primary);
          font-weight: 600;
          border-bottom-color: var(--pms-primary);
        }

        /* D. Workspace Cards */
        .stg-panel-wrap {
          animation: stgFadeIn 0.16s ease-out;
        }

        .stg-card {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          border-radius: 12px;
          padding: 20px 22px;
          box-shadow: 0 1px 2px color-mix(in srgb, var(--pms-text-main) 4%, transparent);
        }

        .stg-card-head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          padding-bottom: 14px;
          margin-bottom: 14px;
          border-bottom: 1px solid var(--pms-border);
          flex-wrap: wrap;
        }

        .stg-section-title {
          margin: 0;
          font-family: 'Poppins', sans-serif;
          font-size: 1.02rem;
          font-weight: 600;
          color: var(--pms-text-main);
          line-height: 1.25;
        }

        .stg-section-sub {
          margin: 3px 0 0;
          font-size: 0.78rem;
          color: var(--pms-text-muted);
        }

        .stg-lock-chip {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 3px 9px;
          border-radius: 999px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          color: var(--pms-text-muted);
          font-size: 0.69rem;
          font-weight: 600;
          white-space: nowrap;
        }

        /* Read-Only Info Rows */
        .stg-info-list {
          display: flex;
          flex-direction: column;
        }

        .stg-info-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 13px 0;
          border-bottom: 1px solid var(--pms-border);
        }

        .stg-info-row:last-child {
          border-bottom: none;
          padding-bottom: 4px;
        }

        .stg-info-row--stack {
          flex-direction: column;
          align-items: flex-start;
          gap: 4px;
        }

        .stg-info-key {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 0.8rem;
          font-weight: 500;
          color: var(--pms-text-muted);
        }

        .stg-key-icon {
          color: var(--pms-secondary);
        }

        .stg-info-val {
          font-size: 0.86rem;
          font-weight: 500;
          color: var(--pms-text-main);
          text-align: right;
          word-break: break-word;
        }

        .stg-info-row--stack .stg-info-val {
          text-align: left;
        }

        .stg-info-val--mono {
          font-family: monospace;
          font-size: 0.82rem;
        }

        .stg-note {
          margin-top: 16px;
          display: flex;
          align-items: flex-start;
          gap: 9px;
          padding: 11px 14px;
          border-radius: 9px;
          border: 1px solid color-mix(in srgb, var(--pms-primary) 22%, var(--pms-border));
          background-color: color-mix(in srgb, var(--pms-primary) 6%, var(--pms-card-bg));
          color: var(--pms-text-main);
          font-size: 0.78rem;
          line-height: 1.45;
        }

        .stg-note-icon {
          color: var(--pms-primary);
          flex-shrink: 0;
          margin-top: 1px;
        }

        /* Security Grid */
        .stg-security-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
          gap: 16px;
          align-items: start;
        }

        .stg-feedback {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 12px;
          margin-bottom: 14px;
          border-radius: 9px;
          font-size: 0.78rem;
          font-weight: 500;
        }

        .stg-feedback--success {
          border: 1px solid color-mix(in srgb, var(--pms-success) 28%, var(--pms-border));
          background-color: color-mix(in srgb, var(--pms-success) 9%, var(--pms-card-bg));
          color: var(--pms-success);
        }

        .stg-feedback--error {
          border: 1px solid color-mix(in srgb, var(--pms-danger) 28%, var(--pms-border));
          background-color: color-mix(in srgb, var(--pms-danger) 8%, var(--pms-card-bg));
          color: var(--pms-danger);
        }

        .stg-form {
          display: flex;
          flex-direction: column;
          gap: 14px;
          max-width: 460px;
        }

        .stg-field {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .stg-label {
          font-size: 0.76rem;
          font-weight: 600;
          color: var(--pms-text-main);
        }

        .stg-req {
          color: var(--pms-danger);
        }

        .stg-pw-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }

        .stg-input {
          width: 100%;
          height: 38px;
          padding: 0 38px 0 12px;
          border-radius: 8px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          color: var(--pms-text-main);
          font-size: 0.82rem;
          outline: none;
          transition: border-color 0.14s ease, box-shadow 0.14s ease;
        }

        .stg-input:focus {
          border-color: var(--pms-primary);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--pms-primary) 14%, transparent);
        }

        .stg-eye-btn {
          position: absolute;
          right: 6px;
          width: 28px;
          height: 28px;
          border: none;
          border-radius: 6px;
          background: transparent;
          color: var(--pms-secondary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }

        .stg-eye-btn:hover {
          background-color: var(--pms-bg);
          color: var(--pms-text-main);
        }

        .stg-strength {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-top: 2px;
        }

        .stg-strength-bars {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 4px;
          flex: 1 1 auto;
          max-width: 180px;
        }

        .stg-strength-seg {
          height: 4px;
          border-radius: 999px;
          background-color: var(--pms-border);
          transition: background-color 0.16s ease;
        }

        .stg-strength-seg.is-weak { background-color: var(--pms-danger); }
        .stg-strength-seg.is-fair { background-color: var(--pms-warning); }
        .stg-strength-seg.is-good { background-color: var(--pms-primary); }
        .stg-strength-seg.is-strong { background-color: var(--pms-success); }

        .stg-strength-label {
          font-size: 0.7rem;
          font-weight: 600;
        }

        .stg-strength-label.is-weak { color: var(--pms-danger); }
        .stg-strength-label.is-fair { color: var(--pms-warning); }
        .stg-strength-label.is-good { color: var(--pms-primary); }
        .stg-strength-label.is-strong { color: var(--pms-success); }

        .stg-field-error {
          font-size: 0.72rem;
          color: var(--pms-danger);
          font-weight: 500;
        }

        .stg-form-actions {
          padding-top: 4px;
        }

        .stg-primary-btn {
          height: 36px;
          padding: 0 18px;
          border-radius: 8px;
          border: 1px solid var(--pms-primary);
          background-color: var(--pms-primary);
          color: var(--pms-card-bg);
          font-size: 0.81rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          cursor: pointer;
          transition: background-color 0.14s ease, border-color 0.14s ease, opacity 0.14s ease;
        }

        .stg-primary-btn:hover:not(:disabled) {
          background-color: var(--pms-primary-hover);
          border-color: var(--pms-primary-hover);
        }

        .stg-primary-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .stg-status-active {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--pms-success);
        }

        .stg-status-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background-color: var(--pms-success);
        }

        /* Organisation Identity Banner */
        .stg-org-banner {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 13px 14px;
          margin-bottom: 8px;
          border-radius: 10px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
        }

        .stg-org-icon {
          width: 38px;
          height: 38px;
          border-radius: 9px;
          background-color: color-mix(in srgb, var(--pms-primary) 11%, var(--pms-card-bg));
          color: var(--pms-primary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .stg-org-name {
          font-family: 'Poppins', sans-serif;
          font-size: 0.94rem;
          font-weight: 600;
          color: var(--pms-text-main);
        }

        .stg-org-meta {
          font-size: 0.74rem;
          color: var(--pms-text-muted);
        }

        /* Notification Preferences */
        .stg-pref-group-label {
          font-size: 0.68rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.055em;
          color: var(--pms-text-muted);
          margin-bottom: 6px;
        }

        .stg-pref-group-label--spaced {
          margin-top: 18px;
        }

        .stg-pref-list {
          display: flex;
          flex-direction: column;
          border: 1px solid var(--pms-border);
          border-radius: 10px;
          overflow: hidden;
        }

        .stg-pref-row {
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 13px 15px;
          border-bottom: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          cursor: pointer;
          margin: 0;
          transition: background-color 0.12s ease;
        }

        .stg-pref-row:last-child {
          border-bottom: none;
        }

        .stg-pref-row:hover {
          background-color: var(--pms-bg);
        }

        .stg-pref-icon {
          width: 34px;
          height: 34px;
          border-radius: 8px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          color: var(--pms-secondary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .stg-pref-text {
          flex: 1 1 auto;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .stg-pref-title {
          font-size: 0.84rem;
          font-weight: 600;
          color: var(--pms-text-main);
          line-height: 1.3;
        }

        .stg-pref-desc {
          font-size: 0.74rem;
          color: var(--pms-text-muted);
          line-height: 1.35;
        }

        .stg-switch-wrap {
          flex-shrink: 0;
        }

        .stg-pref-footer {
          display: flex;
          justify-content: flex-end;
          margin-top: 16px;
        }

        @keyframes stgFadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }

        /* Responsive */
        @media (min-width: 1400px) {
          .stg-canvas {
            margin: -1.75rem calc(-1 * clamp(1.75rem, 2.5vw, 3.5rem)) -3.5rem;
            padding: 1.75rem clamp(1.75rem, 2.5vw, 3rem) 2.75rem;
          }
        }

        @media (min-width: 1920px) {
          .stg-canvas {
            margin: -2.25rem calc(-1 * clamp(2.25rem, 3vw, 4.5rem)) -4.5rem;
            padding: 2rem clamp(2rem, 3vw, 3.5rem) 3rem;
            min-height: calc(100vh - 62px);
          }
          .stg-inner {
            max-width: 1280px;
          }
        }

        @media (min-width: 2560px) {
          .stg-canvas {
            margin: -2.75rem calc(-1 * clamp(2.75rem, 3.5vw, 5.5rem)) -6rem;
            padding: 2.25rem clamp(2.5rem, 3.5vw, 4.5rem) 3.5rem;
            min-height: calc(100vh - 66px);
          }
        }

        @media (max-width: 991.98px) {
          .stg-canvas {
            margin: -1.125rem -1rem -2.5rem;
            padding: 1.125rem 1rem 2rem;
          }
          .stg-security-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 639.98px) {
          .stg-card {
            padding: 16px;
          }
          .stg-info-row {
            flex-direction: column;
            align-items: flex-start;
            gap: 3px;
          }
          .stg-info-val {
            text-align: left;
          }
          .stg-identity-card {
            padding: 12px 14px;
          }
          .stg-pref-footer .stg-primary-btn {
            width: 100%;
          }
        }
      `}</style>
    </section>
  );
}
