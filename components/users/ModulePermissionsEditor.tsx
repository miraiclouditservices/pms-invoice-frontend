'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  CheckCheck,
  RotateCcw,
  ChevronsDownUp,
  ChevronsUpDown,
} from 'lucide-react';
import type { ModulePermissionEntry } from '../../context/AuthContext';

export interface CatalogModule {
  key: string;
  label: string;
  actions: string[];
}

export interface CatalogGroup {
  key: string;
  title: string;
  modules: CatalogModule[];
}

export interface ModuleCatalog {
  actions: string[];
  groups: CatalogGroup[];
  roleDefaults: Record<string, ModulePermissionEntry[]>;
}

const ACTION_LABELS: Record<string, string> = {
  view: 'View',
  create: 'Create',
  edit: 'Edit',
  delete: 'Delete',
  manage: 'Manage',
};

interface ModulePermissionsEditorProps {
  catalog: ModuleCatalog | null;
  loading: boolean;
  selectedRole: string;
  value: ModulePermissionEntry[];
  onChange: (next: ModulePermissionEntry[]) => void;
}

const toActionMap = (entries: ModulePermissionEntry[]): Map<string, Set<string>> => {
  const map = new Map<string, Set<string>>();
  for (const entry of entries || []) {
    map.set(entry.module, new Set(entry.actions));
  }
  return map;
};

const setsEqual = (a?: Set<string>, b?: Set<string>): boolean => {
  const sizeA = a?.size || 0;
  const sizeB = b?.size || 0;
  if (sizeA !== sizeB) return false;
  if (a) {
    for (const v of a) {
      if (!b?.has(v)) return false;
    }
  }
  return true;
};

export const ModulePermissionsEditor: React.FC<ModulePermissionsEditorProps> = ({
  catalog,
  loading,
  selectedRole,
  value,
  onChange,
}) => {
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    () => new Set(['overview', 'properties_teams'])
  );

  const selectedMap = useMemo(() => toActionMap(value), [value]);
  const defaultMap = useMemo(
    () => toActionMap(catalog?.roleDefaults?.[selectedRole] || []),
    [catalog, selectedRole]
  );

  const totalModules = useMemo(
    () => (catalog?.groups || []).reduce((sum, g) => sum + g.modules.length, 0),
    [catalog]
  );

  const enabledModulesCount = useMemo(() => {
    let count = 0;
    for (const set of selectedMap.values()) {
      if (set.size > 0) count += 1;
    }
    return count;
  }, [selectedMap]);

  const customisedCount = useMemo(() => {
    if (!catalog) return 0;
    let count = 0;
    for (const group of catalog.groups) {
      for (const mod of group.modules) {
        if (!setsEqual(selectedMap.get(mod.key), defaultMap.get(mod.key))) {
          count += 1;
        }
      }
    }
    return count;
  }, [catalog, selectedMap, defaultMap]);

  const emitMap = (map: Map<string, Set<string>>) => {
    const next: ModulePermissionEntry[] = [];
    for (const [modKey, actions] of map.entries()) {
      if (actions.size > 0) {
        next.push({ module: modKey, actions: Array.from(actions) });
      }
    }
    onChange(next);
  };

  const toggleGroupExpand = (groupKey: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupKey)) next.delete(groupKey);
      else next.add(groupKey);
      return next;
    });
  };

  const expandAll = () => {
    if (!catalog) return;
    setExpandedGroups(new Set(catalog.groups.map((g) => g.key)));
  };

  const collapseAll = () => setExpandedGroups(new Set());

  const selectAll = () => {
    if (!catalog) return;
    const next = new Map<string, Set<string>>();
    for (const group of catalog.groups) {
      for (const mod of group.modules) {
        next.set(mod.key, new Set(mod.actions));
      }
    }
    emitMap(next);
  };

  const clearAll = () => onChange([]);

  const toggleGroupAll = (group: CatalogGroup, enable: boolean) => {
    const next = new Map(selectedMap);
    for (const mod of group.modules) {
      if (enable) next.set(mod.key, new Set(mod.actions));
      else next.delete(mod.key);
    }
    emitMap(next);
  };

  const setNoAccess = (modKey: string) => {
    const next = new Map(selectedMap);
    next.delete(modKey);
    emitMap(next);
  };

  const toggleAction = (mod: CatalogModule, action: string) => {
    const next = new Map(selectedMap);
    const current = new Set(next.get(mod.key) || []);

    if (current.has(action)) {
      current.delete(action);
    } else {
      current.add(action);
      // Convenience: enabling create/edit/delete/manage implies view when supported
      if (action !== 'view' && mod.actions.includes('view')) {
        current.add('view');
      }
      // Enabling manage selects all supported actions for clarity
      if (action === 'manage') {
        for (const a of mod.actions) current.add(a);
      }
    }

    if (current.size === 0) next.delete(mod.key);
    else next.set(mod.key, current);
    emitMap(next);
  };

  if (loading) {
    return (
      <div className="mpe-wrap">
        <div className="mpe-loading">Loading module permissions catalog...</div>
      </div>
    );
  }

  if (!catalog || catalog.groups.length === 0) {
    return (
      <div className="mpe-wrap">
        <div className="mpe-loading">No configurable modules available for your role.</div>
      </div>
    );
  }

  return (
    <div className="mpe-wrap">
      <div className="mpe-head">
        <div className="mpe-head-left">
          <span className="mpe-head-icon" aria-hidden="true">
            <ShieldCheck size={15} strokeWidth={2} />
          </span>
          <div>
            <div className="mpe-title">Module Access &amp; Permissions</div>
            <div className="mpe-meta">
              <span>{enabledModulesCount} / {totalModules} modules enabled</span>
              {customisedCount > 0 ? (
                <span className="mpe-pill mpe-pill--custom">{customisedCount} customised</span>
              ) : (
                <span className="mpe-pill">Inherited from role</span>
              )}
            </div>
          </div>
        </div>

        <div className="mpe-toolbar">
          <button type="button" className="mpe-tool-btn" onClick={selectAll}>
            <CheckCheck size={12} strokeWidth={2.2} aria-hidden="true" />
            <span>Select All</span>
          </button>
          <button type="button" className="mpe-tool-btn" onClick={clearAll}>
            <RotateCcw size={12} strokeWidth={2.1} aria-hidden="true" />
            <span>Clear All</span>
          </button>
          <button type="button" className="mpe-tool-btn" onClick={expandAll}>
            <ChevronsUpDown size={12} strokeWidth={2.1} aria-hidden="true" />
            <span>Expand</span>
          </button>
          <button type="button" className="mpe-tool-btn" onClick={collapseAll}>
            <ChevronsDownUp size={12} strokeWidth={2.1} aria-hidden="true" />
            <span>Collapse</span>
          </button>
        </div>
      </div>

      <div className="mpe-groups">
        {catalog.groups.map((group) => {
          const isOpen = expandedGroups.has(group.key);
          const groupEnabled = group.modules.filter((m) => (selectedMap.get(m.key)?.size || 0) > 0).length;
          const allGroupSelected = group.modules.every((m) => {
            const set = selectedMap.get(m.key);
            return set && m.actions.every((a) => set.has(a));
          });

          return (
            <div key={group.key} className={`mpe-group ${isOpen ? 'is-open' : ''}`}>
              <div className="mpe-group-head">
                <button
                  type="button"
                  className="mpe-group-toggle"
                  onClick={() => toggleGroupExpand(group.key)}
                  aria-expanded={isOpen}
                >
                  {isOpen ? (
                    <ChevronDown size={14} strokeWidth={2.2} className="mpe-chevron" aria-hidden="true" />
                  ) : (
                    <ChevronRight size={14} strokeWidth={2.2} className="mpe-chevron" aria-hidden="true" />
                  )}
                  <span className="mpe-group-title">{group.title}</span>
                  <span className={`mpe-group-count ${groupEnabled > 0 ? 'has-any' : ''}`}>
                    {groupEnabled}/{group.modules.length}
                  </span>
                </button>

                <button
                  type="button"
                  className="mpe-group-bulk"
                  onClick={() => toggleGroupAll(group, !allGroupSelected)}
                >
                  {allGroupSelected ? 'Clear group' : 'Allow group'}
                </button>
              </div>

              {isOpen && (
                <div className="mpe-group-body">
                  {group.modules.map((mod) => {
                    const currentActions = selectedMap.get(mod.key);
                    const hasAccess = Boolean(currentActions && currentActions.size > 0);
                    const isCustom = !setsEqual(currentActions, defaultMap.get(mod.key));

                    return (
                      <div key={mod.key} className="mpe-mod-row">
                        <div className="mpe-mod-info">
                          <span className="mpe-mod-name">{mod.label}</span>
                          {isCustom && (
                            <span className="mpe-mod-tag">Custom</span>
                          )}
                        </div>

                        <div className="mpe-actions">
                          <button
                            type="button"
                            className={`mpe-chip mpe-chip--none ${!hasAccess ? 'is-active' : ''}`}
                            onClick={() => setNoAccess(mod.key)}
                          >
                            No Access
                          </button>

                          {mod.actions.map((act) => {
                            const active = Boolean(currentActions?.has(act));
                            return (
                              <button
                                key={act}
                                type="button"
                                className={`mpe-chip ${act === 'manage' ? 'mpe-chip--manage' : ''} ${active ? 'is-active' : ''}`}
                                onClick={() => toggleAction(mod, act)}
                                aria-pressed={active}
                              >
                                {ACTION_LABELS[act] || act}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <style jsx global>{`
        .mpe-wrap {
          margin-top: 16px;
          padding-top: 14px;
          border-top: 1px solid var(--pms-border);
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .mpe-loading {
          padding: 16px;
          border-radius: 10px;
          border: 1px dashed var(--pms-border);
          background-color: var(--pms-bg);
          color: var(--pms-text-muted);
          font-size: 0.78rem;
          text-align: center;
        }

        .mpe-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
        }

        .mpe-head-left {
          display: flex;
          align-items: center;
          gap: 9px;
          min-width: 0;
        }

        .mpe-head-icon {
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

        .mpe-title {
          font-size: 0.84rem;
          font-weight: 600;
          color: var(--pms-text-main);
          line-height: 1.25;
        }

        .mpe-meta {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px;
          font-size: 0.71rem;
          color: var(--pms-text-muted);
          margin-top: 1px;
        }

        .mpe-pill {
          padding: 1px 7px;
          border-radius: 999px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          color: var(--pms-secondary);
          font-size: 0.65rem;
          font-weight: 600;
        }

        .mpe-pill--custom {
          background-color: color-mix(in srgb, var(--pms-primary) 10%, var(--pms-card-bg));
          border-color: color-mix(in srgb, var(--pms-primary) 26%, var(--pms-border));
          color: var(--pms-primary);
        }

        .mpe-toolbar {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 5px;
        }

        .mpe-tool-btn {
          height: 26px;
          padding: 0 8px;
          border-radius: 6px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          color: var(--pms-secondary);
          font-size: 0.69rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          cursor: pointer;
          transition: border-color 0.12s ease, color 0.12s ease, background-color 0.12s ease;
        }

        .mpe-tool-btn:hover {
          border-color: var(--pms-primary);
          color: var(--pms-primary);
          background-color: color-mix(in srgb, var(--pms-primary) 6%, var(--pms-card-bg));
        }

        .mpe-groups {
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .mpe-group {
          border: 1px solid var(--pms-border);
          border-radius: 10px;
          background-color: var(--pms-card-bg);
          overflow: hidden;
        }

        .mpe-group-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 8px 11px;
          background-color: var(--pms-bg);
        }

        .mpe-group-toggle {
          flex: 1 1 auto;
          min-width: 0;
          border: none;
          background: transparent;
          padding: 0;
          display: flex;
          align-items: center;
          gap: 6px;
          text-align: left;
          cursor: pointer;
        }

        .mpe-chevron {
          color: var(--pms-text-muted);
          flex-shrink: 0;
        }

        .mpe-group-title {
          font-size: 0.78rem;
          font-weight: 600;
          color: var(--pms-text-main);
        }

        .mpe-group-count {
          font-size: 0.66rem;
          font-weight: 600;
          padding: 1px 6px;
          border-radius: 999px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          color: var(--pms-text-muted);
        }

        .mpe-group-count.has-any {
          background-color: color-mix(in srgb, var(--pms-success) 12%, var(--pms-card-bg));
          border-color: color-mix(in srgb, var(--pms-success) 25%, var(--pms-border));
          color: var(--pms-success);
        }

        .mpe-group-bulk {
          border: none;
          background: transparent;
          padding: 2px 6px;
          border-radius: 5px;
          font-size: 0.69rem;
          font-weight: 600;
          color: var(--pms-primary);
          cursor: pointer;
          white-space: nowrap;
        }

        .mpe-group-bulk:hover {
          background-color: color-mix(in srgb, var(--pms-primary) 10%, var(--pms-card-bg));
        }

        .mpe-group-body {
          display: flex;
          flex-direction: column;
          border-top: 1px solid var(--pms-border);
        }

        .mpe-mod-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 8px 11px;
          border-bottom: 1px solid var(--pms-border);
          flex-wrap: wrap;
        }

        .mpe-mod-row:last-child {
          border-bottom: none;
        }

        .mpe-mod-info {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          min-width: 155px;
        }

        .mpe-mod-name {
          font-size: 0.76rem;
          font-weight: 500;
          color: var(--pms-text-main);
        }

        .mpe-mod-tag {
          font-size: 0.6rem;
          font-weight: 700;
          padding: 1px 5px;
          border-radius: 4px;
          background-color: color-mix(in srgb, var(--pms-warning) 18%, var(--pms-card-bg));
          color: var(--pms-text-main);
          text-transform: uppercase;
          letter-spacing: 0.03em;
        }

        .mpe-actions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 4px;
        }

        .mpe-chip {
          height: 24px;
          padding: 0 8px;
          border-radius: 6px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          color: var(--pms-secondary);
          font-size: 0.68rem;
          font-weight: 500;
          cursor: pointer;
          transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease;
        }

        .mpe-chip:hover {
          border-color: var(--pms-secondary);
          color: var(--pms-text-main);
        }

        .mpe-chip.is-active {
          background-color: color-mix(in srgb, var(--pms-primary) 12%, var(--pms-card-bg));
          border-color: var(--pms-primary);
          color: var(--pms-primary);
          font-weight: 600;
        }

        .mpe-chip--manage.is-active {
          background-color: color-mix(in srgb, var(--pms-success) 13%, var(--pms-card-bg));
          border-color: var(--pms-success);
          color: var(--pms-success);
        }

        .mpe-chip--none.is-active {
          background-color: color-mix(in srgb, var(--pms-danger) 10%, var(--pms-card-bg));
          border-color: color-mix(in srgb, var(--pms-danger) 35%, var(--pms-border));
          color: var(--pms-danger);
        }

        @media (max-width: 639.98px) {
          .mpe-mod-row {
            flex-direction: column;
            align-items: flex-start;
            gap: 6px;
          }
          .mpe-mod-info {
            min-width: 0;
          }
        }
      `}</style>
    </div>
  );
};
