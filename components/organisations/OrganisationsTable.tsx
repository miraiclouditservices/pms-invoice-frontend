'use client';

import React from 'react';
import { Eye, Pencil, Pause, Play, Trash2, Mail, Phone } from 'lucide-react';

export interface SubscriptionPlanSummary {
  _id: string;
  planName: string;
  planCode?: string;
  monthlyPrice?: number;
}

export interface OrganisationRowItem {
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
  subscriptionPlanId?: SubscriptionPlanSummary | any;
  status: string;
  maxProperties?: number;
  maxUsers?: number;
  createdAt?: string;
}

interface ColumnDef {
  key: string;
  label: string;
  className: string;
  align?: 'left' | 'right';
}

const TABLE_COLUMNS: ColumnDef[] = [
  { key: 'organisation', label: 'Organisation', className: 'org-col-org' },
  { key: 'type', label: 'Type', className: 'org-col-type' },
  { key: 'contact', label: 'Primary Admin / Contact', className: 'org-col-contact' },
  { key: 'location', label: 'Location', className: 'org-col-location' },
  { key: 'plan', label: 'Plan & Capacity', className: 'org-col-plan' },
  { key: 'status', label: 'Status', className: 'org-col-status' },
  { key: 'actions', label: 'Actions', className: 'org-col-actions', align: 'right' },
];

export const OrganisationStatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const variant =
    status === 'ACTIVE'
      ? 'is-active'
      : status === 'SUSPENDED'
        ? 'is-suspended'
        : 'is-trial';

  return (
    <span className={`org-status-badge ${variant}`}>
      <span className="org-status-dot" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
};

interface ActionsProps {
  org: OrganisationRowItem;
  onView: (org: OrganisationRowItem) => void;
  onEdit: (org: OrganisationRowItem) => void;
  onToggleStatus: (org: OrganisationRowItem) => void;
  onDelete: (org: OrganisationRowItem) => void;
}

export const OrganisationActions: React.FC<ActionsProps> = ({
  org,
  onView,
  onEdit,
  onToggleStatus,
  onDelete,
}) => {
  const isActive = org.status === 'ACTIVE';

  return (
    <div className="org-actions-group" role="group" aria-label={`Actions for ${org.name}`}>
      <button
        type="button"
        onClick={() => onView(org)}
        className="org-action-btn"
        title="View Details"
        aria-label={`View ${org.name}`}
      >
        <Eye size={14} strokeWidth={1.9} />
      </button>
      <button
        type="button"
        onClick={() => onEdit(org)}
        className="org-action-btn"
        title="Edit Organisation"
        aria-label={`Edit ${org.name}`}
      >
        <Pencil size={14} strokeWidth={1.9} />
      </button>
      <button
        type="button"
        onClick={() => onToggleStatus(org)}
        className={`org-action-btn ${isActive ? 'is-warn' : 'is-success'}`}
        title={isActive ? 'Suspend Organisation' : 'Activate Organisation'}
        aria-label={isActive ? `Suspend ${org.name}` : `Activate ${org.name}`}
      >
        {isActive ? <Pause size={14} strokeWidth={1.9} /> : <Play size={14} strokeWidth={1.9} />}
      </button>
      <button
        type="button"
        onClick={() => onDelete(org)}
        className="org-action-btn is-danger"
        title="Archive Organisation"
        aria-label={`Archive ${org.name}`}
      >
        <Trash2 size={14} strokeWidth={1.9} />
      </button>
    </div>
  );
};

interface TableProps {
  organisations: OrganisationRowItem[];
  onView: (org: OrganisationRowItem) => void;
  onEdit: (org: OrganisationRowItem) => void;
  onToggleStatus: (org: OrganisationRowItem) => void;
  onDelete: (org: OrganisationRowItem) => void;
}

const getPlanText = (org: OrganisationRowItem) => {
  const planName = org.subscriptionPlanId?.planName || 'Standard Plan';
  const monthlyPrice = org.subscriptionPlanId?.monthlyPrice;
  return monthlyPrice ? `${planName} (₹${monthlyPrice}/mo)` : planName;
};

const getLocationLines = (org: OrganisationRowItem) => ({
  cityState: `${org.city || 'Hyderabad'}, ${org.state || 'Telangana'}`,
  country: org.country || 'India',
});

export const OrganisationsTable: React.FC<TableProps> = ({
  organisations,
  onView,
  onEdit,
  onToggleStatus,
  onDelete,
}) => {
  return (
    <>
      {/* Desktop & Tablet Semantic Table */}
      <div className="org-table-desktop">
        <div className="org-table-scroll">
          <table className="org-table">
            <colgroup>
              {TABLE_COLUMNS.map(col => (
                <col key={col.key} className={col.className} />
              ))}
            </colgroup>
            <thead>
              <tr>
                {TABLE_COLUMNS.map(col => (
                  <th
                    key={col.key}
                    scope="col"
                    className={col.align === 'right' ? 'org-th-right' : undefined}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {organisations.map(org => {
                const { cityState, country } = getLocationLines(org);
                const planLabel = getPlanText(org);

                return (
                  <tr key={org._id} className="org-row">
                    <td>
                      <div className="org-entity-meta">
                        <div className="org-entity-name" title={org.name}>
                          {org.name}
                        </div>
                        <span className="org-code-badge">CODE: {org.code}</span>
                      </div>
                    </td>

                    <td>
                      <span className="org-type-badge">{org.type}</span>
                    </td>

                    <td>
                      <div className="org-contact-block">
                        <div className="org-contact-name" title={org.primaryContactName}>
                          {org.primaryContactName}
                        </div>
                        <div className="org-contact-line" title={org.contactEmail}>
                          <Mail size={12} strokeWidth={1.85} className="org-contact-icon org-contact-icon--primary" aria-hidden="true" />
                          <span className="org-contact-text">{org.contactEmail}</span>
                        </div>
                        {org.contactPhone && (
                          <div className="org-contact-line org-contact-line--muted" title={org.contactPhone}>
                            <Phone size={12} strokeWidth={1.85} className="org-contact-icon" aria-hidden="true" />
                            <span className="org-contact-text">{org.contactPhone}</span>
                          </div>
                        )}
                      </div>
                    </td>

                    <td>
                      <div className="org-location-city">{cityState}</div>
                      <div className="org-location-country">{country}</div>
                    </td>

                    <td>
                      <div className="org-plan-cell">
                        <span className="org-plan-badge" title={planLabel}>
                          {planLabel}
                        </span>
                        <div className="org-plan-limit">
                          {org.maxProperties || 5} Props &bull; {org.maxUsers || 100} Users
                        </div>
                      </div>
                    </td>

                    <td>
                      <OrganisationStatusBadge status={org.status} />
                    </td>

                    <td className="org-td-right">
                      <OrganisationActions
                        org={org}
                        onView={onView}
                        onEdit={onEdit}
                        onToggleStatus={onToggleStatus}
                        onDelete={onDelete}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Structured Cards (< 768px) */}
      <div className="org-mobile-list" aria-label="Organisations list">
        {organisations.map(org => {
          const { cityState, country } = getLocationLines(org);
          const planLabel = getPlanText(org);

          return (
            <article key={org._id} className="org-mobile-card">
              <div className="org-mobile-card-head">
                <div className="org-entity-meta">
                  <div className="org-entity-name">{org.name}</div>
                  <div className="org-mobile-tags">
                    <span className="org-code-badge">CODE: {org.code}</span>
                    <span className="org-type-badge">{org.type}</span>
                  </div>
                </div>
                <OrganisationStatusBadge status={org.status} />
              </div>

              <div className="org-mobile-grid">
                <div className="org-mobile-field">
                  <span className="org-mobile-label">Primary Admin</span>
                  <div className="org-contact-name">{org.primaryContactName}</div>
                  <div className="org-contact-line" title={org.contactEmail}>
                    <Mail size={12} strokeWidth={1.85} className="org-contact-icon org-contact-icon--primary" aria-hidden="true" />
                    <span className="org-contact-text">{org.contactEmail}</span>
                  </div>
                  {org.contactPhone && (
                    <div className="org-contact-line org-contact-line--muted">
                      <Phone size={12} strokeWidth={1.85} className="org-contact-icon" aria-hidden="true" />
                      <span className="org-contact-text">{org.contactPhone}</span>
                    </div>
                  )}
                </div>

                <div className="org-mobile-field">
                  <span className="org-mobile-label">Location</span>
                  <div className="org-location-city">{cityState}</div>
                  <div className="org-location-country">{country}</div>
                </div>

                <div className="org-mobile-field org-mobile-field--full">
                  <span className="org-mobile-label">Plan &amp; Capacity</span>
                  <div className="org-plan-cell">
                    <span className="org-plan-badge">{planLabel}</span>
                    <span className="org-plan-limit">
                      {org.maxProperties || 5} Props &bull; {org.maxUsers || 100} Users
                    </span>
                  </div>
                </div>
              </div>

              <div className="org-mobile-card-footer">
                <OrganisationActions
                  org={org}
                  onView={onView}
                  onEdit={onEdit}
                  onToggleStatus={onToggleStatus}
                  onDelete={onDelete}
                />
              </div>
            </article>
          );
        })}
      </div>

      <style jsx global>{`
        .org-table-desktop {
          display: block;
          width: 100%;
        }

        .org-table-scroll {
          width: 100%;
          overflow-x: hidden;
        }

        .org-table {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
          margin: 0;
        }

        .org-col-org { width: 17%; }
        .org-col-type { width: 10.5%; }
        .org-col-contact { width: 22%; }
        .org-col-location { width: 10.5%; }
        .org-col-plan { width: 15%; }
        .org-col-status { width: 11.5%; }
        .org-col-actions { width: 13.5%; }

        .org-table thead th {
          padding: 13px 12px;
          background-color: var(--pms-bg);
          border-bottom: 1px solid var(--pms-border);
          font-size: 0.72rem;
          font-weight: 600;
          line-height: 1.2;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: var(--pms-secondary);
          text-align: left;
          white-space: nowrap;
        }

        .org-table thead th.org-th-right,
        .org-table tbody td.org-td-right {
          text-align: right;
        }

        .org-table thead th:first-child,
        .org-table tbody td:first-child {
          padding-left: 20px;
        }

        .org-table thead th:last-child,
        .org-table tbody td:last-child {
          padding-right: 20px;
        }

        .org-table tbody tr.org-row {
          height: 86px;
          border-bottom: 1px solid var(--pms-border);
          transition: background-color 0.14s ease;
        }

        .org-table tbody tr.org-row:last-child {
          border-bottom: none;
        }

        .org-table tbody tr.org-row:hover {
          background-color: color-mix(in srgb, var(--pms-bg) 78%, var(--pms-card-bg));
        }

        .org-table tbody td {
          padding: 15px 10px;
          vertical-align: middle;
          color: var(--pms-text-main);
          overflow: hidden;
        }

        .org-table tbody td:nth-child(6),
        .org-table thead th:nth-child(6) {
          overflow: visible;
          padding-left: 8px;
          padding-right: 8px;
        }

        .org-entity-meta {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 5px;
          min-width: 0;
        }

        .org-entity-name {
          font-size: 0.84rem;
          font-weight: 600;
          line-height: 1.35;
          color: var(--pms-text-main);
          max-width: 100%;
          overflow-wrap: break-word;
        }

        .org-code-badge {
          display: inline-flex;
          align-items: center;
          padding: 2px 7px;
          border-radius: 5px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          color: var(--pms-secondary);
          font-family: monospace;
          font-size: 0.65rem;
          font-weight: 600;
          letter-spacing: 0.03em;
          line-height: 1.25;
          white-space: nowrap;
        }

        .org-type-badge {
          display: inline-flex;
          align-items: center;
          padding: 4px 8px;
          border-radius: 6px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          color: var(--pms-text-main);
          font-size: 0.67rem;
          font-weight: 600;
          line-height: 1.2;
          letter-spacing: 0.02em;
          white-space: nowrap;
        }

        .org-contact-block {
          display: flex;
          flex-direction: column;
          gap: 3px;
          min-width: 0;
        }

        .org-contact-name {
          font-size: 0.8125rem;
          font-weight: 600;
          line-height: 1.3;
          color: var(--pms-text-main);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .org-contact-line {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.74rem;
          line-height: 1.35;
          color: var(--pms-secondary);
          min-width: 0;
        }

        .org-contact-line--muted {
          font-size: 0.72rem;
          color: var(--pms-text-muted);
        }

        .org-contact-icon {
          flex-shrink: 0;
          color: var(--pms-text-muted);
        }

        .org-contact-icon--primary {
          color: var(--pms-primary);
        }

        .org-contact-text {
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .org-location-city {
          font-size: 0.78rem;
          font-weight: 500;
          line-height: 1.35;
          color: var(--pms-text-main);
        }

        .org-location-country {
          font-size: 0.72rem;
          line-height: 1.3;
          color: var(--pms-text-muted);
          margin-top: 2px;
        }

        .org-plan-cell {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 5px;
          min-width: 0;
        }

        .org-plan-badge {
          display: inline-block;
          padding: 4px 8px;
          border-radius: 6px;
          background-color: color-mix(in srgb, var(--pms-primary) 10%, var(--pms-card-bg));
          color: var(--pms-primary-hover);
          font-size: 0.71rem;
          font-weight: 600;
          line-height: 1.35;
          white-space: normal;
          overflow-wrap: break-word;
          max-width: 100%;
        }

        .org-plan-limit {
          font-size: 0.7rem;
          line-height: 1.3;
          color: var(--pms-text-muted);
          white-space: nowrap;
        }

        .org-status-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 4px 9px;
          border-radius: 999px;
          font-size: 0.66rem;
          font-weight: 600;
          letter-spacing: 0.02em;
          line-height: 1.2;
          white-space: nowrap;
        }

        .org-status-badge.is-active {
          background-color: color-mix(in srgb, var(--pms-success) 14%, var(--pms-card-bg));
          color: var(--pms-success);
        }

        .org-status-badge.is-suspended {
          background-color: color-mix(in srgb, var(--pms-warning) 18%, var(--pms-card-bg));
          color: var(--pms-text-main);
        }

        .org-status-badge.is-trial {
          background-color: var(--pms-bg);
          color: var(--pms-secondary);
        }

        .org-status-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background-color: currentColor;
          flex-shrink: 0;
        }

        .org-actions-group {
          display: inline-flex;
          align-items: center;
          border: 1px solid var(--pms-border);
          border-radius: 8px;
          overflow: hidden;
          background-color: var(--pms-card-bg);
          vertical-align: middle;
        }

        .org-action-btn {
          width: 28px;
          height: 28px;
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

        .org-action-btn:last-child {
          border-right: none;
        }

        .org-action-btn:hover {
          background-color: var(--pms-bg);
          color: var(--pms-text-main);
        }

        .org-action-btn.is-warn {
          color: var(--pms-warning);
        }

        .org-action-btn.is-warn:hover {
          background-color: color-mix(in srgb, var(--pms-warning) 14%, var(--pms-card-bg));
        }

        .org-action-btn.is-success {
          color: var(--pms-success);
        }

        .org-action-btn.is-success:hover {
          background-color: color-mix(in srgb, var(--pms-success) 12%, var(--pms-card-bg));
        }

        .org-action-btn.is-danger {
          color: var(--pms-danger);
        }

        .org-action-btn.is-danger:hover {
          background-color: color-mix(in srgb, var(--pms-danger) 10%, var(--pms-card-bg));
        }

        /* Mobile Card List */
        .org-mobile-list {
          display: none;
          flex-direction: column;
          gap: 12px;
          padding: 14px;
        }

        .org-mobile-card {
          border: 1px solid var(--pms-border);
          border-radius: 12px;
          background-color: var(--pms-card-bg);
          padding: 14px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .org-mobile-card-head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 10px;
          padding-bottom: 10px;
          border-bottom: 1px solid var(--pms-border);
        }

        .org-mobile-tags {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px;
        }

        .org-mobile-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .org-mobile-field {
          display: flex;
          flex-direction: column;
          gap: 3px;
          min-width: 0;
        }

        .org-mobile-field--full {
          grid-column: span 2;
        }

        .org-mobile-label {
          font-size: 0.68rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: var(--pms-text-muted);
        }

        .org-mobile-card-footer {
          display: flex;
          justify-content: flex-end;
          padding-top: 10px;
          border-top: 1px solid var(--pms-border);
        }

        /* Controlled horizontal scroll only on compact laptops/tablets */
        @media (max-width: 1239.98px) and (min-width: 768px) {
          .org-table-scroll {
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
          }

          .org-table {
            min-width: 920px;
          }
        }

        /* Mobile switches cleanly to cards */
        @media (max-width: 767.98px) {
          .org-table-desktop {
            display: none;
          }

          .org-mobile-list {
            display: flex;
          }

          .org-mobile-grid {
            grid-template-columns: 1fr;
          }

          .org-mobile-field--full {
            grid-column: span 1;
          }
        }

        /* Large Screens (>= 1440px) */
        @media (min-width: 1440px) {
          .org-col-org { width: 17.5%; }
          .org-col-type { width: 10%; }
          .org-col-contact { width: 23.5%; }
          .org-col-location { width: 11%; }
          .org-col-plan { width: 15.5%; }
          .org-col-status { width: 11%; }
          .org-col-actions { width: 11.5%; }

          .org-contact-line,
          .org-location-city {
            font-size: 0.8rem;
          }

          .org-entity-name {
            font-size: 0.875rem;
          }
        }

        /* 1920px+ Wide Displays */
        @media (min-width: 1920px) {
          .org-table tbody tr.org-row {
            height: 92px;
          }

          .org-table thead th,
          .org-table tbody td {
            padding-left: 16px;
            padding-right: 16px;
          }

          .org-table thead th:first-child,
          .org-table tbody td:first-child {
            padding-left: 24px;
          }

          .org-table thead th:last-child,
          .org-table tbody td:last-child {
            padding-right: 24px;
          }
        }
      `}</style>
    </>
  );
};
