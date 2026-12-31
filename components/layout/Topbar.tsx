'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Menu,
  Receipt,
  Video,
  MessageSquare,
  Bell,
  ChevronDown,
  PlusCircle,
  SlidersHorizontal,
  Settings,
  LogOut,
  ShieldCheck,
  Clock,
  LayoutGrid,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { apiClient } from '../../lib/apiClient';

interface TopbarProps {
  onMenuClick?: () => void;
}

const TopbarComponent: React.FC<TopbarProps> = ({ onMenuClick }) => {
  const { user, properties, activeProperty, switchProperty, logout } = useAuth();
  const { notifications, unreadCctvCount, refreshUnreadCount } = useSocket();
  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [acknowledgingId, setAcknowledgingId] = useState<string | null>(null);

  const notifsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const hasCritical = notifications.some(
    (n) => n.severity === 'CRITICAL' || n.severity === 'HIGH'
  );
  const isTaxInvoiceOnly = user?.primaryRole?.toUpperCase() === 'TAX_INVOICE_USER';
  const alertCount = unreadCctvCount > 0 ? unreadCctvCount : notifications.length;
  const displayName = user?.fullName || `${user?.firstName || 'User'} ${user?.lastName || ''}`.trim();
  const userInitial = (user?.firstName?.[0] || displayName[0] || 'U').toUpperCase();

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (notifsRef.current && !notifsRef.current.contains(target)) {
        setShowNotifs(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setShowProfile(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowNotifs(false);
        setShowProfile(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleAcknowledge = async (e: React.MouseEvent, notifId?: string) => {
    e.stopPropagation();
    if (!notifId) return;
    try {
      setAcknowledgingId(notifId);
      await apiClient.patch(`/cctv/notifications/${notifId}/acknowledge`, {
        notes: 'Acknowledged from topbar quick alert',
      });
      refreshUnreadCount();
    } catch (err) {
      console.error('Error acknowledging alert:', err);
    } finally {
      setAcknowledgingId(null);
    }
  };

  const getSeverityClass = (severity?: string) => {
    switch (severity) {
      case 'CRITICAL':
        return 'pms-severity--critical';
      case 'HIGH':
        return 'pms-severity--high';
      case 'MEDIUM':
        return 'pms-severity--medium';
      default:
        return 'pms-severity--default';
    }
  };

  const toggleNotifs = () => {
    setShowNotifs((prev) => !prev);
    setShowProfile(false);
  };

  const toggleProfile = () => {
    setShowProfile((prev) => !prev);
    setShowNotifs(false);
  };

  return (
    <header className="pms-topbar">
      {/* Left Section: Mobile Drawer Trigger + Property Selector */}
      <div className="pms-topbar-left">
        <button
          type="button"
          className="pms-topbar-icon-btn pms-topbar-menu-btn"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          title="Open menu"
        >
          <Menu size={18} strokeWidth={1.9} />
        </button>

        {properties.length > 0 && (
          <div className="pms-property-picker">
            <label htmlFor="pms-property-select" className="pms-property-label">
              Property:
            </label>
            {user?.isPropertyLocked || properties.length === 1 ? (
              <div
                className="pms-property-select"
                style={{ display: 'inline-flex', alignItems: 'center', cursor: 'default', paddingRight: '12px' }}
                title="Assigned property (locked by access policy)"
              >
                {activeProperty?.name || properties[0]?.name} ({activeProperty?.propertyType || properties[0]?.propertyType})
              </div>
            ) : (
              <div className="pms-property-select-wrap">
                <select
                  id="pms-property-select"
                  className="pms-property-select"
                  value={activeProperty?._id || ''}
                  onChange={(e) => switchProperty(e.target.value)}
                  aria-label="Select active property"
                >
                  {properties.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.propertyType})
                    </option>
                  ))}
                </select>
                <ChevronDown size={15} strokeWidth={2} className="pms-property-chevron" aria-hidden="true" />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right / Action Section */}
      <div className="pms-topbar-right">
        {/* Tax Invoice Specialist Actions vs Standard Actions */}
        {isTaxInvoiceOnly ? (
          <>
            <Link
              href="/invoices/create"
              className="pms-topbar-cta pms-topbar-cta--solid"
              title="Create New Tax Invoice"
            >
              <PlusCircle size={15} strokeWidth={2} />
              <span className="pms-topbar-cta-label">Create Invoice</span>
            </Link>

            <Link
              href="/invoices/settings"
              className="pms-topbar-icon-btn"
              title="Tax, Cashfree & SMTP Settings"
              aria-label="Tax, Cashfree and SMTP Settings"
            >
              <SlidersHorizontal size={16} strokeWidth={1.85} />
            </Link>
          </>
        ) : (
          <>
            <Link
              href="/invoices"
              className="pms-topbar-cta"
              title="Tax Invoices, Cashfree Online Payments & GST Billing"
            >
              <Receipt size={15} strokeWidth={1.9} className="pms-topbar-cta-icon" />
              <span className="pms-topbar-cta-label">Tax Invoices &amp; Pay</span>
              <span className="pms-topbar-cta-badge">Cashfree</span>
            </Link>

            <Link
              href="/cctv"
              className="pms-topbar-icon-btn"
              title="CCTV Surveillance Matrix"
              aria-label="CCTV Surveillance Matrix"
            >
              <Video size={16} strokeWidth={1.85} />
            </Link>

            <Link
              href="/chat"
              className="pms-topbar-icon-btn"
              title="Global Live Chat"
              aria-label="Global Live Chat"
            >
              <MessageSquare size={16} strokeWidth={1.85} />
              <span className="pms-topbar-dot pms-topbar-dot--online" aria-hidden="true" />
            </Link>
          </>
        )}

        {/* Notifications Popover */}
        <div className="pms-topbar-popover-wrap" ref={notifsRef}>
          <button
            type="button"
            className={`pms-topbar-icon-btn ${hasCritical ? 'has-critical' : ''}`}
            onClick={toggleNotifs}
            title="Real-time CCTV & System Notifications"
            aria-label="Notifications"
            aria-expanded={showNotifs}
          >
            <Bell size={16} strokeWidth={1.85} />
            {alertCount > 0 && (
              <span className={`pms-topbar-count ${hasCritical ? 'is-critical' : ''}`}>
                {alertCount > 99 ? '99+' : alertCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div className="pms-dropdown-panel pms-dropdown-panel--notifs" role="dialog" aria-label="Live alerts">
              <div className="pms-dropdown-header">
                <div className="pms-dropdown-title-wrap">
                  <h6 className="pms-dropdown-title">Live CCTV &amp; Alerts</h6>
                  {unreadCctvCount > 0 && (
                    <span className="pms-severity pms-severity--critical">
                      {unreadCctvCount} Unread
                    </span>
                  )}
                </div>
                <Link
                  href="/notifications"
                  onClick={() => setShowNotifs(false)}
                  className="pms-dropdown-link"
                >
                  View all <ArrowRight size={13} strokeWidth={2} />
                </Link>
              </div>

              <div className="pms-notif-list">
                {notifications.length === 0 ? (
                  <div className="pms-notif-empty">
                    <ShieldCheck size={28} strokeWidth={1.6} className="pms-notif-empty-icon" />
                    <span>All systems secure. No new alerts.</span>
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`pms-notif-item ${n.status === 'UNREAD' ? 'is-unread' : ''}`}
                    >
                      <div className="pms-notif-item-top">
                        <div className="pms-notif-item-title">{n.title}</div>
                        {n.severity && (
                          <span className={`pms-severity ${getSeverityClass(n.severity)}`}>
                            {n.severity}
                          </span>
                        )}
                      </div>

                      {n.message && <p className="pms-notif-item-msg">{n.message}</p>}

                      <div className="pms-notif-item-footer">
                        <span className="pms-notif-item-time">
                          <Clock size={12} strokeWidth={1.8} />
                          <span>{n.time || 'Just now'}</span>
                        </span>

                        <div className="pms-notif-item-actions">
                          {n.requiresAcknowledgement && n.status !== 'ACKNOWLEDGED' && n.notificationId && (
                            <button
                              type="button"
                              onClick={(e) => handleAcknowledge(e, n.notificationId)}
                              disabled={acknowledgingId === n.notificationId}
                              className="pms-mini-btn pms-mini-btn--danger"
                            >
                              {acknowledgingId === n.notificationId ? '...' : 'Ack'}
                            </button>
                          )}
                          <Link
                            href="/notifications"
                            onClick={() => setShowNotifs(false)}
                            className="pms-mini-btn"
                          >
                            View
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="pms-dropdown-footer">
                <Link
                  href="/cctv"
                  onClick={() => setShowNotifs(false)}
                  className="pms-dropdown-footer-btn"
                >
                  <LayoutGrid size={14} strokeWidth={1.9} />
                  <span>Open CCTV Command Center</span>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Profile Dropdown */}
        <div className="pms-topbar-popover-wrap" ref={profileRef}>
          <button
            type="button"
            onClick={toggleProfile}
            className="pms-profile-trigger"
            aria-label="Account menu"
            aria-expanded={showProfile}
            title={displayName}
          >
            <span className="pms-profile-avatar" aria-hidden="true">
              {userInitial}
            </span>
            <span className="pms-profile-meta">
              <span className="pms-profile-name">{displayName}</span>
              <span className="pms-profile-role">{user?.primaryRole || 'USER'}</span>
            </span>
            <ChevronDown
              size={14}
              strokeWidth={2}
              className={`pms-profile-chevron ${showProfile ? 'is-open' : ''}`}
              aria-hidden="true"
            />
          </button>

          {showProfile && (
            <div className="pms-dropdown-panel pms-dropdown-panel--profile" role="menu" aria-label="User menu">
              <div className="pms-profile-card-head">
                <div className="pms-profile-card-name">{displayName}</div>
                <div className="pms-profile-card-email">{user?.email}</div>
                <span className="pms-profile-card-role">{user?.primaryRole}</span>
              </div>

              <div className="pms-dropdown-menu-list">
                <Link
                  href="/settings"
                  onClick={() => setShowProfile(false)}
                  className="pms-dropdown-menu-item"
                  role="menuitem"
                >
                  <Settings size={15} strokeWidth={1.85} />
                  <span>Settings &amp; Profile</span>
                </Link>
                <Link
                  href="/cctv"
                  onClick={() => setShowProfile(false)}
                  className="pms-dropdown-menu-item"
                  role="menuitem"
                >
                  <Video size={15} strokeWidth={1.85} />
                  <span>CCTV Surveillance</span>
                </Link>
                <Link
                  href="/notifications"
                  onClick={() => setShowProfile(false)}
                  className="pms-dropdown-menu-item"
                  role="menuitem"
                >
                  <Bell size={15} strokeWidth={1.85} />
                  <span>Notification Centre</span>
                </Link>
              </div>

              <div className="pms-dropdown-divider" />

              <button
                type="button"
                onClick={logout}
                className="pms-dropdown-menu-item pms-dropdown-menu-item--danger"
                role="menuitem"
              >
                <LogOut size={15} strokeWidth={1.85} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export const Topbar = React.memo(TopbarComponent);
