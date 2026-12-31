'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { ShieldCheck, ArrowRight, Users } from 'lucide-react';
import { apiClient } from '../../lib/apiClient';

export default function RolesPage() {
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadRoles = async () => {
      setLoading(true);
      try {
        const res = await apiClient.get('/rbac/roles');
        if (active && res.data?.success) {
          setRoles(res.data.data || []);
        }
      } catch (err) {
        console.error('Failed to load roles', err);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadRoles();
    return () => {
      active = false;
    };
  }, []);

  const activeCount = useMemo(
    () => roles.filter((r) => (r.status || 'ACTIVE') === 'ACTIVE').length,
    [roles]
  );

  return (
    <section className="roles-canvas" aria-label="Configured Roles">
      <div className="roles-inner">
        <header className="roles-header">
          <div>
            <h1 className="roles-title">Roles &amp; Permissions</h1>
            <p className="roles-subtitle">
              Configure per-user module access and permissions directly when adding staff accounts
            </p>
          </div>
          <Link href="/users" className="roles-cta">
            <Users size={15} strokeWidth={2} aria-hidden="true" />
            <span>Manage Users &amp; Access</span>
            <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
          </Link>
        </header>

        <div className="roles-card">
          <div className="roles-card-head">
            <span className="roles-card-title">
              <ShieldCheck size={15} strokeWidth={2} aria-hidden="true" />
              <span>Configured Roles ({roles.length})</span>
            </span>
            <span className="roles-count-pill">{activeCount} Active</span>
          </div>

          {loading ? (
            <div className="roles-loading">Loading configured roles...</div>
          ) : roles.length === 0 ? (
            <div className="roles-loading">No custom roles found. Default system roles apply automatically.</div>
          ) : (
            <div className="roles-table-wrap">
              <table className="roles-table">
                <thead>
                  <tr>
                    <th>Role Name &amp; Code</th>
                    <th>Scope Level</th>
                    <th>Property Target</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {roles.map((r) => (
                    <tr key={r._id}>
                      <td>
                        <div className="roles-name">{r.roleName}</div>
                        <div className="roles-code">{r.roleCode}</div>
                      </td>
                      <td>
                        <span className="roles-badge">{r.scopeType}</span>
                      </td>
                      <td>
                        <span className="roles-badge roles-badge--primary">{r.propertyType}</span>
                      </td>
                      <td>
                        <span className="roles-badge roles-badge--success">{r.status || 'ACTIVE'}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <style jsx global>{`
        .roles-canvas {
          margin: -1.5rem -2rem -3rem;
          padding: 1.35rem 1.75rem 2.25rem;
          min-height: calc(100vh - 60px);
          background-color: color-mix(in srgb, var(--pms-border) 28%, var(--pms-bg));
        }

        .roles-inner {
          width: 100%;
          max-width: 1480px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .roles-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          padding-bottom: 14px;
          border-bottom: 1px solid var(--pms-border);
        }

        .roles-title {
          margin: 0;
          font-family: 'Poppins', sans-serif;
          font-size: clamp(1.375rem, 1.8vw, 1.5625rem);
          font-weight: 600;
          line-height: 1.2;
          color: var(--pms-text-main);
        }

        .roles-subtitle {
          margin: 3px 0 0;
          font-size: 0.8125rem;
          color: var(--pms-text-muted);
        }

        .roles-cta {
          height: 36px;
          padding: 0 14px;
          border-radius: 9px;
          border: 1px solid var(--pms-primary);
          background-color: var(--pms-primary);
          color: var(--pms-card-bg);
          font-size: 0.81rem;
          font-weight: 600;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          white-space: nowrap;
        }

        .roles-cta:hover {
          background-color: var(--pms-primary-hover);
          border-color: var(--pms-primary-hover);
          color: var(--pms-card-bg);
        }

        .roles-card {
          border-radius: 12px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          overflow: hidden;
        }

        .roles-card-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 13px 18px;
          border-bottom: 1px solid var(--pms-border);
        }

        .roles-card-title {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-size: 0.88rem;
          font-weight: 600;
          color: var(--pms-text-main);
        }

        .roles-count-pill {
          font-size: 0.68rem;
          font-weight: 600;
          padding: 2px 8px;
          border-radius: 999px;
          background-color: color-mix(in srgb, var(--pms-success) 12%, var(--pms-card-bg));
          color: var(--pms-success);
        }

        .roles-loading {
          padding: 28px 18px;
          text-align: center;
          font-size: 0.82rem;
          color: var(--pms-text-muted);
        }

        .roles-table-wrap {
          width: 100%;
          overflow-x: auto;
        }

        .roles-table {
          width: 100%;
          border-collapse: collapse;
        }

        .roles-table thead th {
          padding: 11px 18px;
          background-color: var(--pms-bg);
          border-bottom: 1px solid var(--pms-border);
          font-size: 0.69rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.045em;
          color: var(--pms-text-muted);
          text-align: left;
        }

        .roles-table tbody td {
          padding: 12px 18px;
          border-bottom: 1px solid var(--pms-border);
          vertical-align: middle;
        }

        .roles-table tbody tr:last-child td {
          border-bottom: none;
        }

        .roles-name {
          font-size: 0.84rem;
          font-weight: 600;
          color: var(--pms-text-main);
        }

        .roles-code {
          font-family: monospace;
          font-size: 0.7rem;
          color: var(--pms-text-muted);
        }

        .roles-badge {
          display: inline-flex;
          align-items: center;
          padding: 3px 8px;
          border-radius: 6px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          color: var(--pms-text-main);
          font-size: 0.7rem;
          font-weight: 600;
        }

        .roles-badge--primary {
          background-color: color-mix(in srgb, var(--pms-primary) 10%, var(--pms-card-bg));
          border-color: color-mix(in srgb, var(--pms-primary) 24%, var(--pms-border));
          color: var(--pms-primary);
        }

        .roles-badge--success {
          background-color: color-mix(in srgb, var(--pms-success) 12%, var(--pms-card-bg));
          border-color: color-mix(in srgb, var(--pms-success) 24%, var(--pms-border));
          color: var(--pms-success);
        }

        @media (min-width: 1400px) {
          .roles-canvas {
            margin: -1.75rem calc(-1 * clamp(1.75rem, 2.5vw, 3.5rem)) -3.5rem;
            padding: 1.5rem clamp(1.75rem, 2.5vw, 3rem) 2.5rem;
          }
        }

        @media (max-width: 991.98px) {
          .roles-canvas {
            margin: -1.125rem -1rem -2.5rem;
            padding: 1rem 1rem 2rem;
          }
        }
      `}</style>
    </section>
  );
}
