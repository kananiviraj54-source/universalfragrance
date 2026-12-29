import React, { useMemo, useState } from 'react';
import { formatIST } from '../../../utils/erpHelpers';

function getRoleBadge(role) {
  switch (String(role || '').toLowerCase()) {
    case 'owner':
      return 'erp-badge erp-badge-danger';
    case 'manager':
      return 'erp-badge erp-badge-accent';
    default:
      return 'erp-badge erp-badge-success';
  }
}

function getIstDateKey(date = new Date()) {
  const ms = date instanceof Date ? date.getTime() : Date.parse(date);
  if (!Number.isFinite(ms)) return '';
  return new Date(ms + 330 * 60 * 1000).toISOString().slice(0, 10);
}

function formatDuration(totalSeconds) {
  const sec = Math.max(0, Math.round(Number(totalSeconds || 0)));
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  const remSec = sec % 60;
  if (mins < 60) return remSec > 0 ? `${mins}m ${remSec}s` : `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`;
}

function formatRelativeSeen(iso) {
  if (!iso) return 'No activity yet';
  const diffSec = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
  if (!Number.isFinite(diffSec)) return formatIST(iso);
  if (diffSec < 90) return 'Active right now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return formatIST(iso);
}

const DATE_PRESETS = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: '7d', label: 'Last 7 Days' },
  { id: 'all', label: 'All Time' }
];

export function ErpTeamAuditView({
  adminUsers = [],
  auditLogs = [],
  activitySessions = [],
  currentAdmin = { adminCode: '', adminName: '', adminRole: '' },
  token,
  onRefresh,
  showToast
}) {
  const isOwner = String(currentAdmin?.adminRole || '').toLowerCase() === 'owner';

  const [datePreset, setDatePreset] = useState('today');
  const [selectedAdmin, setSelectedAdmin] = useState(() => {
    const firstNonOwner = (adminUsers || []).find(
      (u) => String(u.role || '').toLowerCase() !== 'owner'
    );
    return firstNonOwner?.admin_code || 'all';
  });
  const [filterAction, setFilterAction] = useState('all');

  const [form, setForm] = useState({
    adminCode: '',
    displayName: '',
    role: 'manager',
    pin: ''
  });
  const [creating, setCreating] = useState(false);
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPin, setResetPin] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const { todayKey, yesterdayKey, weekCutoffKey } = useMemo(() => {
    const now = new Date();
    const today = getIstDateKey(now);
    const yest = getIstDateKey(new Date(now.getTime() - 86400000));
    const week = getIstDateKey(new Date(now.getTime() - 6 * 86400000));
    return { todayKey: today, yesterdayKey: yest, weekCutoffKey: week };
  }, []);

  const matchesDateKey = (dateKey) => {
    if (datePreset === 'all') return true;
    if (!dateKey) return false;
    if (datePreset === 'today') return dateKey === todayKey;
    if (datePreset === 'yesterday') return dateKey === yesterdayKey;
    if (datePreset === '7d') return dateKey >= weekCutoffKey;
    return true;
  };

  const rangeSessions = useMemo(
    () =>
      (activitySessions || []).filter((s) =>
        matchesDateKey(s.date_ist || getIstDateKey(s.last_seen_at))
      ),
    [activitySessions, datePreset, todayKey, yesterdayKey, weekCutoffKey]
  );

  const rangeLogs = useMemo(
    () => (auditLogs || []).filter((l) => matchesDateKey(getIstDateKey(l.created_at))),
    [auditLogs, datePreset, todayKey, yesterdayKey, weekCutoffKey]
  );

  const statsByAdmin = useMemo(() => {
    const map = new Map();
    for (const u of adminUsers || []) {
      map.set(u.admin_code, {
        adminCode: u.admin_code,
        totalSeconds: 0,
        actionCount: 0,
        lastSeenAt: u.last_login_at || '',
        lastModuleLabel: ''
      });
    }
    for (const s of rangeSessions) {
      const code = String(s.admin_code || '').trim();
      if (!code) continue;
      if (!map.has(code)) {
        map.set(code, {
          adminCode: code,
          totalSeconds: 0,
          actionCount: 0,
          lastSeenAt: '',
          lastModuleLabel: ''
        });
      }
      const entry = map.get(code);
      entry.totalSeconds += Number(s.active_seconds || 0);
      if (!entry.lastSeenAt || Date.parse(s.last_seen_at) > Date.parse(entry.lastSeenAt)) {
        entry.lastSeenAt = s.last_seen_at;
        entry.lastModuleLabel = s.module_label || s.module_key || '';
      }
    }
    for (const l of rangeLogs) {
      const code = String(l.admin_code || '').trim();
      if (!code) continue;
      if (!map.has(code)) {
        map.set(code, {
          adminCode: code,
          totalSeconds: 0,
          actionCount: 0,
          lastSeenAt: l.created_at || '',
          lastModuleLabel: ''
        });
      }
      map.get(code).actionCount += 1;
    }
    return map;
  }, [adminUsers, rangeSessions, rangeLogs]);

  const activeAdminSessions = useMemo(
    () =>
      rangeSessions.filter(
        (s) => selectedAdmin === 'all' || String(s.admin_code || '') === selectedAdmin
      ),
    [rangeSessions, selectedAdmin]
  );

  const sectionBreakdown = useMemo(() => {
    const byMod = new Map();
    let grandSec = 0;
    for (const s of activeAdminSessions) {
      const key = String(s.module_key || s.workspace || 'overview');
      const label = String(s.module_label || key);
      const secs = Number(s.active_seconds || 0);
      grandSec += secs;
      if (!byMod.has(key)) {
        byMod.set(key, {
          moduleKey: key,
          moduleLabel: label,
          sourceApp: s.source_app || 'uf_desk',
          totalSeconds: 0,
          sessions: 0,
          lastSeenAt: s.last_seen_at || '',
          lastAction: s.last_action || ''
        });
      }
      const cur = byMod.get(key);
      cur.totalSeconds += secs;
      cur.sessions += 1;
      if (!cur.lastSeenAt || Date.parse(s.last_seen_at) > Date.parse(cur.lastSeenAt)) {
        cur.lastSeenAt = s.last_seen_at;
        cur.moduleLabel = label;
        if (s.last_action) cur.lastAction = s.last_action;
      }
    }
    const items = Array.from(byMod.values()).sort((a, b) => b.totalSeconds - a.totalSeconds);
    return { items, grandSec };
  }, [activeAdminSessions]);

  const uniqueActions = useMemo(() => {
    const set = new Set(rangeLogs.map((l) => l.action).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [rangeLogs]);

  const filteredLogs = useMemo(
    () =>
      rangeLogs.filter((l) => {
        if (selectedAdmin !== 'all' && l.admin_code !== selectedAdmin) return false;
        if (filterAction !== 'all' && l.action !== filterAction) return false;
        return true;
      }),
    [rangeLogs, selectedAdmin, filterAction]
  );

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    if (!form.adminCode.trim() || !form.displayName.trim() || form.pin.trim().length < 4) {
      showToast('Enter Admin ID (2+ chars), Name, and PIN (4+ chars).');
      return;
    }
    setCreating(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create Admin ID');
      showToast(`Created Admin ID ${data.user.admin_code} (${data.user.display_name})`);
      setForm({ adminCode: '', displayName: '', role: 'manager', pin: '' });
      await onRefresh();
    } catch (err) {
      showToast(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (u) => {
    setUpdatingId(u.id);
    try {
      const res = await fetch(`/api/admin/users/${u.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ isActive: !u.is_active })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update status');
      showToast(`${u.admin_code} ${data.user.is_active ? 'activated' : 'paused'}`);
      await onRefresh();
    } catch (err) {
      showToast(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleResetPinSubmit = async (e) => {
    e.preventDefault();
    if (!resetTarget || resetPin.trim().length < 4) {
      showToast('PIN must be at least 4 characters.');
      return;
    }
    setUpdatingId(resetTarget.id);
    try {
      const res = await fetch(`/api/admin/users/${resetTarget.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ pin: resetPin.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update PIN');
      showToast(`PIN updated for ${resetTarget.admin_code}`);
      setResetTarget(null);
      setResetPin('');
      await onRefresh();
    } catch (err) {
      showToast(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteAdmin = async (u) => {
    if (!window.confirm(`Delete Admin ID "${u.admin_code}" (${u.display_name})? Audit logs will remain intact.`)) {
      return;
    }
    setUpdatingId(u.id);
    try {
      const res = await fetch(`/api/admin/users/${u.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete Admin ID');
      showToast(`Removed Admin ID ${u.admin_code}`);
      if (selectedAdmin === u.admin_code) setSelectedAdmin('all');
      await onRefresh();
    } catch (err) {
      showToast(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  if (!isOwner) {
    return null;
  }

  return (
    <div className="erp-view" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Top Privacy & Period Filter Header */}
      <div className="erp-card">
        <div className="erp-sales-filter-bar" style={{ gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: 15 }}>Owner-Only Staff Monitor</strong>
              <span className="erp-badge erp-badge-danger">HIDDEN FROM MANAGERS</span>
              <span className="erp-mono" style={{ fontSize: 12, opacity: 0.8 }}>
                Signed in: {currentAdmin.adminCode}
              </span>
            </div>
            <p className="erp-hint" style={{ marginTop: 4 }}>
              Dekhein har ID ne kitna time kis section mein kaam kiya (Shipping Labels, Meesho, Flipkart, Website Catalog, Invoices, Stocks) aur kya changes kiye. Manager ID ko ye tab aur audit data kabhi nahi dikhega.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            {DATE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`erp-btn erp-btn-sm ${datePreset === p.id ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
                onClick={() => setDatePreset(p.id)}
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              className="erp-btn erp-btn-secondary erp-btn-sm"
              onClick={onRefresh}
            >
              ↻ Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Clickable Team Member Time & Status Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 12
        }}
      >
        <button
          type="button"
          onClick={() => setSelectedAdmin('all')}
          className="erp-card"
          style={{
            textAlign: 'left',
            cursor: 'pointer',
            border: selectedAdmin === 'all' ? '2px solid var(--accent)' : '1px solid var(--border)',
            background: selectedAdmin === 'all' ? 'var(--accent-soft)' : 'var(--bg-card)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <strong>All Team Combined</strong>
            <span className="erp-badge erp-badge-accent">{adminUsers.length} IDs</span>
          </div>
          <div style={{ fontSize: 22, fontWeight: 800 }}>
            {formatDuration(
              Array.from(statsByAdmin.values()).reduce((s, v) => s + v.totalSeconds, 0)
            )}
          </div>
          <div className="erp-hint" style={{ marginTop: 4 }}>
            {rangeLogs.length} action{rangeLogs.length === 1 ? '' : 's'} logged in period
          </div>
        </button>

        {adminUsers.map((u) => {
          const st = statsByAdmin.get(u.admin_code) || {
            totalSeconds: 0,
            actionCount: 0,
            lastSeenAt: u.last_login_at,
            lastModuleLabel: ''
          };
          const isSelected = selectedAdmin === u.admin_code;
          const isLiveNow =
            st.lastSeenAt && Date.now() - Date.parse(st.lastSeenAt) < 120000;

          return (
            <button
              key={u.id}
              type="button"
              onClick={() => setSelectedAdmin(u.admin_code)}
              className="erp-card"
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                border: isSelected ? '2px solid var(--accent)' : '1px solid var(--border)',
                background: isSelected ? 'var(--accent-soft)' : 'var(--bg-card)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <div>
                  <span className="erp-mono" style={{ fontWeight: 800, fontSize: 13 }}>
                    {u.admin_code}
                  </span>
                  <div style={{ fontSize: 12.5, fontWeight: 600 }}>{u.display_name}</div>
                </div>
                <span className={getRoleBadge(u.role)}>{u.role}</span>
              </div>

              <div style={{ fontSize: 22, fontWeight: 800 }}>
                {formatDuration(st.totalSeconds)}
              </div>

              <div className="erp-hint" style={{ marginTop: 4, display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                <span style={{ color: isLiveNow ? 'var(--success)' : undefined, fontWeight: isLiveNow ? 700 : 400 }}>
                  {isLiveNow ? '● Active now' : formatRelativeSeen(st.lastSeenAt)}
                </span>
                <span>{st.actionCount} actions</span>
              </div>
              {st.lastModuleLabel ? (
                <div className="erp-hint" style={{ marginTop: 3, fontSize: 11 }}>
                  Last: {st.lastModuleLabel}
                </div>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Selected Admin ID: Time Spent per Section */}
      <div className="erp-settings-grid">
        <div className="erp-card">
          <div className="erp-card-header">
            <div>
              <h3>
                Time Spent by Section{' '}
                {selectedAdmin === 'all' ? '(All IDs)' : `(${selectedAdmin})`}
              </h3>
              <p className="erp-hint">
                Har section ka active time (Shipping Labels &amp; Crop, Website Catalog, Invoices, Meesho, Flipkart, etc.)
              </p>
            </div>
            <span className="erp-badge erp-badge-accent">
              Total: {formatDuration(sectionBreakdown.grandSec)}
            </span>
          </div>

          {sectionBreakdown.items.length ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {sectionBreakdown.items.map((sec) => {
                const pct =
                  sectionBreakdown.grandSec > 0
                    ? Math.max(4, Math.round((sec.totalSeconds / sectionBreakdown.grandSec) * 100))
                    : 0;
                return (
                  <div key={sec.moduleKey}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 4,
                        gap: 8
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 13 }}>{sec.moduleLabel}</strong>
                        <span className="erp-badge erp-badge-accent" style={{ fontSize: 10 }}>
                          {sec.sourceApp === 'uf_desk' ? 'UF Desk' : 'Website Admin'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <strong className="erp-mono">{formatDuration(sec.totalSeconds)}</strong>
                        <span className="erp-hint">({pct}%)</span>
                      </div>
                    </div>
                    <div
                      style={{
                        height: 8,
                        borderRadius: 999,
                        background: 'var(--bg-elevated)',
                        overflow: 'hidden'
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          background: 'var(--accent)',
                          borderRadius: 999
                        }}
                      />
                    </div>
                    <div className="erp-hint" style={{ fontSize: 11, marginTop: 3 }}>
                      Last active: {formatRelativeSeen(sec.lastSeenAt)}
                      {sec.lastAction ? ` · ${sec.lastAction}` : ''}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="erp-empty-state">
              No timed sessions recorded for {selectedAdmin === 'all' ? 'this period' : selectedAdmin} yet. When a staff or manager opens any tab, their active time updates live every 30s.
            </div>
          )}
        </div>

        {/* Session History Timeline */}
        <div className="erp-card">
          <div className="erp-card-header">
            <h3>Section Session Timeline ({activeAdminSessions.length})</h3>
            <span className="erp-badge erp-badge-success">Live Tracked</span>
          </div>

          <div className="erp-table-responsive" style={{ maxHeight: 340, overflowY: 'auto' }}>
            <table className="erp-data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Section</th>
                  <th>Duration</th>
                  <th>Window (IST)</th>
                </tr>
              </thead>
              <tbody>
                {activeAdminSessions.length ? (
                  activeAdminSessions.map((s) => (
                    <tr key={s.id || s.session_key}>
                      <td>
                        <strong className="erp-mono">{s.admin_code}</strong>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{s.module_label || s.module_key}</div>
                        <span className="erp-hint" style={{ fontSize: 10.5 }}>
                          {s.source_app === 'uf_desk' ? 'UF Desk' : 'Website Admin'}
                          {s.last_action ? ` · ${s.last_action}` : ''}
                        </span>
                      </td>
                      <td>
                        <span className="erp-badge erp-badge-accent">
                          {formatDuration(s.active_seconds)}
                        </span>
                      </td>
                      <td className="erp-hint" style={{ fontSize: 11 }}>
                        {formatIST(s.started_at)} → {formatIST(s.last_seen_at)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4}>
                      <div className="erp-empty-state">No timed sessions in selected range.</div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Full Admin Audit Log */}
      <div className="erp-card">
        <div className="erp-card-header">
          <div>
            <h3>
              Detailed Action Audit Trail{' '}
              {selectedAdmin === 'all' ? '' : `for ${selectedAdmin} `}({filteredLogs.length})
            </h3>
            <p className="erp-hint">
              Har change (Catalog, Stock, Labels Printed, Meesho/Flipkart, Orders, Invoices, Settings) timestamp aur ID ke saath.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <select
              value={selectedAdmin}
              onChange={(e) => setSelectedAdmin(e.target.value)}
              style={{ width: 'auto', minWidth: 145 }}
            >
              <option value="all">All Admin IDs</option>
              {adminUsers.map((u) => (
                <option key={u.id} value={u.admin_code}>
                  {u.admin_code} ({u.display_name})
                </option>
              ))}
            </select>
            <select
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              style={{ width: 'auto', minWidth: 165 }}
            >
              {uniqueActions.map((act) => (
                <option key={act} value={act}>
                  {act === 'all' ? 'All Actions' : act}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="erp-table-responsive">
          <table className="erp-data-table">
            <thead>
              <tr>
                <th>Time (IST)</th>
                <th>Done By</th>
                <th>Action</th>
                <th>Reference</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.length ? (
                filteredLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="erp-hint" style={{ whiteSpace: 'nowrap' }}>
                      {formatIST(log.created_at)}
                    </td>
                    <td>
                      <strong className="erp-mono">{log.admin_code}</strong>{' '}
                      <span className="erp-hint">({log.admin_name})</span>
                    </td>
                    <td>
                      <span className="erp-badge erp-badge-accent">{log.action}</span>
                    </td>
                    <td className="erp-mono">{log.entity_ref || '—'}</td>
                    <td>{log.summary}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5}>
                    <div className="erp-empty-state">No admin actions recorded in this period.</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Team Directory + Create Form */}
      <div className="erp-settings-grid">
        <div className="erp-card">
          <div className="erp-card-header">
            <h3>Admin &amp; Staff IDs</h3>
            <span className="erp-badge erp-badge-accent">Owner Controlled</span>
          </div>

          <div className="erp-table-responsive">
            <table className="erp-data-table">
              <thead>
                <tr>
                  <th>Admin ID</th>
                  <th>Name &amp; Role</th>
                  <th>Status</th>
                  <th>Last Login (IST)</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {adminUsers.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong className="erp-mono">{u.admin_code}</strong>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{u.display_name}</div>
                      <span className={getRoleBadge(u.role)} style={{ marginTop: 3 }}>
                        {u.role}
                      </span>
                    </td>
                    <td>
                      <span className={`erp-badge ${u.is_active ? 'erp-badge-success' : 'erp-badge-warning'}`}>
                        {u.is_active ? 'Active' : 'Paused'}
                      </span>
                    </td>
                    <td className="erp-hint">
                      {u.last_login_at ? formatIST(u.last_login_at) : 'Never'}
                    </td>
                    <td>
                      <div className="erp-btn-group">
                        <button
                          type="button"
                          disabled={updatingId === u.id}
                          className="erp-btn erp-btn-secondary erp-btn-sm"
                          onClick={() => {
                            setResetTarget(u);
                            setResetPin('');
                          }}
                        >
                          Reset PIN
                        </button>
                        {u.admin_code !== 'OWNER' && (
                          <>
                            <button
                              type="button"
                              disabled={updatingId === u.id}
                              className="erp-btn erp-btn-ghost erp-btn-sm"
                              onClick={() => handleToggleActive(u)}
                            >
                              {u.is_active ? 'Pause' : 'Activate'}
                            </button>
                            <button
                              type="button"
                              disabled={updatingId === u.id}
                              className="erp-btn erp-btn-danger erp-btn-sm"
                              onClick={() => handleDeleteAdmin(u)}
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <form className="erp-card" onSubmit={handleCreateAdmin}>
          <div className="erp-card-header">
            <h3>Create New Staff / Manager ID</h3>
            <span className="erp-badge erp-badge-success">Tracked Automatically</span>
          </div>

          <div className="erp-form-row">
            <div className="erp-form-group">
              <label>Admin ID (Login Username) *</label>
              <input
                type="text"
                required
                value={form.adminCode}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    adminCode: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '')
                  }))
                }
                placeholder="e.g. MANAGER1, RAVI, PACK02"
              />
            </div>

            <div className="erp-form-group">
              <label>Full Name *</label>
              <input
                type="text"
                required
                value={form.displayName}
                onChange={(e) => setForm((p) => ({ ...p, displayName: e.target.value }))}
                placeholder="e.g. Ravi Patel"
              />
            </div>
          </div>

          <div className="erp-form-row">
            <div className="erp-form-group">
              <label>Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
              >
                <option value="manager">Manager (Full Ops · Monitor Hidden)</option>
                <option value="staff">Staff (Pack, Invoices &amp; Orders)</option>
                <option value="owner">Co-Owner (Can View Team Monitor)</option>
              </select>
            </div>

            <div className="erp-form-group">
              <label>Login PIN / Password (4+ chars) *</label>
              <input
                type="password"
                required
                value={form.pin}
                onChange={(e) => setForm((p) => ({ ...p, pin: e.target.value }))}
                placeholder="Create login PIN"
              />
            </div>
          </div>

          {resetTarget && (
            <div
              style={{
                padding: 12,
                borderRadius: 12,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--accent)',
                marginBottom: 12
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>
                Reset PIN for {resetTarget.admin_code} ({resetTarget.display_name})
              </div>
              <div className="erp-form-row" style={{ alignItems: 'center' }}>
                <input
                  type="password"
                  value={resetPin}
                  onChange={(e) => setResetPin(e.target.value)}
                  placeholder="New PIN (4+ chars)"
                  style={{ flex: 1 }}
                />
                <button
                  type="button"
                  className="erp-btn erp-btn-primary erp-btn-sm"
                  onClick={handleResetPinSubmit}
                >
                  Save PIN
                </button>
                <button
                  type="button"
                  className="erp-btn erp-btn-ghost erp-btn-sm"
                  onClick={() => setResetTarget(null)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <button type="submit" disabled={creating} className="erp-btn erp-btn-primary">
            {creating ? 'Creating...' : '+ Create Admin ID'}
          </button>
        </form>
      </div>
    </div>
  );
}
