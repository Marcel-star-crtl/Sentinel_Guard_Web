import React, { useState, useEffect, useCallback } from 'react';
import { superadminAPI } from '../../api/endpoints/superadmin';
import { handleApiError } from '../../api/client';
import { listScripApplications, updateScripStatus } from '../../api/scrip.api';

// ── Status config ─────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  submitted:    { label: 'Submitted',    bg: 'bg-blue-100',   text: 'text-blue-800',   dot: 'bg-blue-500'   },
  under_review: { label: 'Under Review', bg: 'bg-yellow-100', text: 'text-yellow-800', dot: 'bg-yellow-500' },
  confirmed:    { label: 'Confirmed',    bg: 'bg-purple-100', text: 'text-purple-800', dot: 'bg-purple-500' },
  enrolled:     { label: 'Enrolled',     bg: 'bg-indigo-100', text: 'text-indigo-800', dot: 'bg-indigo-500' },
  completed:    { label: 'Completed',    bg: 'bg-green-100',  text: 'text-green-800',  dot: 'bg-green-500'  },
  recommended:  { label: 'Recommended',  bg: 'bg-teal-100',   text: 'text-teal-800',   dot: 'bg-teal-500'   },
  rejected:     { label: 'Rejected',     bg: 'bg-red-100',    text: 'text-red-800',    dot: 'bg-red-500'    },
};

const TRACK_ICONS = { Finance: '💰', Security: '🛡️', IT: '💻', Health: '🏥', Logistics: '📦' };

const ALL_STATUSES = Object.keys(STATUS_CONFIG);

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || { label: status, bg: 'bg-gray-100', text: 'text-gray-700', dot: 'bg-gray-400' };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${cfg.bg} ${cfg.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

// ── Application detail modal ──────────────────────────────────────────────────
function ApplicationModal({ app, onClose, onStatusUpdate }) {
  const [newStatus, setNewStatus]   = useState(app.status);
  const [notes, setNotes]           = useState(app.reviewNotes || '');
  const [saving, setSaving]         = useState(false);
  const [saveError, setSaveError]   = useState('');

  const handleSave = async () => {
    if (newStatus === app.status && notes === (app.reviewNotes || '')) { onClose(); return; }
    setSaving(true);
    setSaveError('');
    try {
      await updateScripStatus(app._id, { status: newStatus, reviewNotes: notes });
      onStatusUpdate(app._id, newStatus, notes);
      onClose();
    } catch (err) {
      setSaveError(err.message || 'Failed to update status');
    } finally {
      setSaving(false);
    }
  };

  const identity   = app.identity   || {};
  const legal      = app.legal      || {};
  const employment = app.employment || {};
  const education  = app.education  || {};

  const Section = ({ title, rows }) => (
    <div className="mb-5">
      <div className="text-xs font-semibold tracking-widest text-gray-400 uppercase mb-2 flex items-center gap-2">
        <span className="flex-1 h-px bg-gray-100" />
        {title}
        <span className="flex-1 h-px bg-gray-100" />
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-2">
        {rows.filter(r => r.value).map(({ label, value }) => (
          <div key={label}>
            <div className="text-xs text-gray-400">{label}</div>
            <div className="text-sm text-gray-900 font-medium break-words">{value}</div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {identity.firstName} {identity.lastName}
            </h2>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-xs font-mono text-gray-500">{app.referenceCode}</span>
              <StatusBadge status={app.status} />
              <span className="text-xs text-gray-400">
                {TRACK_ICONS[identity.programArea]} {identity.programArea}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl font-light w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100">✕</button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-6">
          <Section title="Identification" rows={[
            { label: 'Email',         value: identity.email },
            { label: 'Phone',         value: identity.phone },
            { label: 'Date of Birth', value: identity.dob },
            { label: 'Gender',        value: identity.gender },
            { label: 'Nationality',   value: identity.nationality },
            { label: 'ID / Passport', value: identity.idNumber },
            { label: 'Photo',         value: identity.photoFileName },
          ]} />

          <Section title="Legal & Residency" rows={[
            { label: 'Criminal Record', value: legal.criminalRecord },
            { label: 'Details',         value: legal.criminalDetails },
            { label: 'Address',         value: [legal.address, legal.quarter, legal.city, legal.region, legal.country].filter(Boolean).join(', ') },
            { label: 'IDP',             value: legal.isIdp === 'Yes' ? `Yes — since ${legal.idpSince}` : 'No' },
          ]} />

          <Section title="Employment" rows={[
            { label: 'Enrolled',    value: employment.enrolled },
            { label: 'Start Date',  value: employment.startDate },
            ...(employment.jobs || []).map((j, i) => ({
              label: `Position ${i + 1}`, value: [j.role, j.company, j.years].filter(Boolean).join(' · ')
            })),
          ]} />

          <Section title="Education" rows={[
            { label: 'Qualification 1', value: [education.edu1Cert, education.edu1Institution, education.edu1Year].filter(Boolean).join(' — ') },
            { label: 'Qualification 2', value: [education.edu2Cert, education.edu2Institution, education.edu2Year].filter(Boolean).join(' — ') },
            ...(education.certifications || []).map((c, i) => ({
              label: `Cert ${i + 1}`, value: [c.name, c.institution, c.year].filter(Boolean).join(' · ')
            })),
          ]} />

          {/* Status update */}
          <div className="border-t pt-5 mt-2">
            <div className="text-xs font-semibold tracking-widest text-gray-400 uppercase mb-3">Update Application Status</div>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">New Status</label>
                <select
                  value={newStatus}
                  onChange={e => setNewStatus(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {ALL_STATUSES.map(s => (
                    <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Submitted</label>
                <div className="text-sm text-gray-700 pt-2">{new Date(app.submittedAt).toLocaleDateString()}</div>
              </div>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Review Notes</label>
              <textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={3}
                placeholder="Internal notes visible to admins only…"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              />
            </div>
            {saveError && <p className="text-xs text-red-600 mt-2">⚠ {saveError}</p>}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t flex justify-end gap-3 bg-gray-50 rounded-b-xl">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors">
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving}
            className="px-5 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg font-medium transition-colors flex items-center gap-2">
            {saving && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Dashboard ────────────────────────────────────────────────────────────
const SuperAdminDashboard = () => {
  const [stats, setStats] = useState({ totalAgencies: 0, activeGuards: 0, monthlyRevenue: 0, activeSOS: 0 });
  const [recentActivity, setRecentActivity]   = useState([]);
  const [platformLoading, setPlatformLoading] = useState(true);
  const [platformError, setPlatformError]     = useState('');

  // SCRIP state
  const [applications, setApplications]   = useState([]);
  const [scripLoading, setScripLoading]   = useState(true);
  const [scripError, setScripError]       = useState('');
  const [scripTotal, setScripTotal]       = useState(0);
  const [currentPage, setCurrentPage]     = useState(1);
  const [statusFilter, setStatusFilter]   = useState('');
  const [trackFilter, setTrackFilter]     = useState('');
  const [selectedApp, setSelectedApp]     = useState(null);

  const PAGE_LIMIT = 10;

  // ── Load platform stats ───────────────────────────────────────────────────
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [dashboardData, agencies] = await Promise.all([
          superadminAPI.getDashboard(),
          superadminAPI.getAgencies(),
        ]);
        if (!active) return;
        setStats({
          totalAgencies:  dashboardData?.agencies?.total  || 0,
          activeGuards:   dashboardData?.guards?.active   || 0,
          monthlyRevenue: dashboardData?.revenue?.monthly || 0,
          activeSOS:      dashboardData?.sos?.active      || 0,
        });
        setRecentActivity(
          (agencies || []).slice(0, 5).map(a => ({
            id: a._id, agency: a.name,
            guards: a.guardCount || 0, sites: a.siteCount || 0,
            status: a.status || 'unknown',
            time: a.createdAt ? new Date(a.createdAt).toLocaleString() : 'N/A',
          }))
        );
      } catch (err) {
        if (!active) return;
        setPlatformError(handleApiError(err).message || 'Failed to load dashboard');
      } finally {
        if (active) setPlatformLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  // ── Load SCRIP applications ───────────────────────────────────────────────
  const loadApplications = useCallback(() => {
  let active = true;
  setScripLoading(true);
  setScripError('');

  listScripApplications({
    page:  currentPage,
    limit: PAGE_LIMIT,
    sort:  '-submittedAt',
    ...(statusFilter && { status: statusFilter }),
    ...(trackFilter  && { programArea: trackFilter }),
  })
    .then((data) => {
      if (!active) return;
      setApplications(data.applications || []);
      setScripTotal(data.pagination?.total || 0);
    })
    .catch((err) => {
      if (!active) return;
      setScripError(handleApiError(err).message || 'Failed to load applications');
    })
    .finally(() => {
      if (active) setScripLoading(false);
    });

  return () => { active = false; };
}, [currentPage, statusFilter, trackFilter]);

  useEffect(() => { loadApplications(); }, [loadApplications]);

  // Reset to page 1 when filters change
  useEffect(() => { setCurrentPage(1); }, [statusFilter, trackFilter]);

  const handleStatusUpdate = (id, newStatus, notes) => {
    setApplications(prev =>
      prev.map(a => a._id === id ? { ...a, status: newStatus, reviewNotes: notes } : a)
    );
  };

  const totalPages = Math.ceil(scripTotal / PAGE_LIMIT);

  // ── Status summary counts (from current fetch) ────────────────────────────
  const statusCounts = applications.reduce((acc, a) => {
    acc[a.status] = (acc[a.status] || 0) + 1;
    return acc;
  }, {});

  const statCards = [
    { label: 'Total Agencies',   value: stats.totalAgencies,                        icon: '🏢', color: 'bg-blue-500',   trend: 'Live' },
    { label: 'Active Guards',    value: stats.activeGuards.toLocaleString(),         icon: '👮', color: 'bg-green-500',  trend: 'Live' },
    { label: 'Monthly Revenue',  value: `${stats.monthlyRevenue.toLocaleString()} FCFA`, icon: '💰', color: 'bg-yellow-500', trend: 'Live' },
    { label: 'Active SOS',       value: stats.activeSOS,                             icon: '🚨', color: 'bg-red-500',    trend: 'Requires attention' },
  ];

  return (
    <div className="space-y-8">

      {/* ── Page header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Platform Overview</h1>
          <p className="text-gray-500 mt-1">Monitor all agencies, SCRIP registrations, and system health</p>
        </div>
        <button className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium text-sm transition-colors">
          ⚙️ System Settings
        </button>
      </div>

      {/* ── Platform stat cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((stat, i) => (
          <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">{stat.label}</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{stat.value}</p>
                <p className="text-xs text-gray-400 mt-1">{stat.trend}</p>
              </div>
              <div className={`${stat.color} w-14 h-14 rounded-full flex items-center justify-center text-2xl shadow`}>
                {stat.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── SCRIP Applications ── */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">

        {/* Table header */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                📋 SCRIP Registrations
                {scripTotal > 0 && (
                  <span className="text-sm font-normal text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                    {scripTotal} total
                  </span>
                )}
              </h2>
              <p className="text-sm text-gray-500 mt-0.5">Due diligence applications from programme candidates</p>
            </div>
            <button
              onClick={loadApplications}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1 self-start sm:self-auto"
            >
              ↺ Refresh
            </button>
          </div>

          {/* Status summary pills */}
          {!scripLoading && applications.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-4">
              {Object.entries(statusCounts).map(([status, count]) => (
                <span key={status} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer transition-all
                  ${statusFilter === status
                    ? 'ring-2 ring-offset-1 ring-blue-400 ' + STATUS_CONFIG[status]?.bg + ' ' + STATUS_CONFIG[status]?.text
                    : STATUS_CONFIG[status]?.bg + ' ' + STATUS_CONFIG[status]?.text + ' opacity-70 hover:opacity-100'
                  }`}
                  onClick={() => setStatusFilter(prev => prev === status ? '' : status)}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${STATUS_CONFIG[status]?.dot}`} />
                  {STATUS_CONFIG[status]?.label} ({count})
                </span>
              ))}
            </div>
          )}

          {/* Filters */}
          <div className="flex flex-wrap gap-3 mt-4">
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm text-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
            >
              <option value="">All statuses</option>
              {ALL_STATUSES.map(s => <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>)}
            </select>
            <select
              value={trackFilter}
              onChange={e => setTrackFilter(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm text-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
            >
              <option value="">All tracks</option>
              {['Finance', 'Security', 'IT', 'Health', 'Logistics'].map(t => (
                <option key={t} value={t}>{TRACK_ICONS[t]} {t}</option>
              ))}
            </select>
            {(statusFilter || trackFilter) && (
              <button
                onClick={() => { setStatusFilter(''); setTrackFilter(''); }}
                className="text-xs text-gray-400 hover:text-gray-600 underline"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Table */}
        {scripLoading ? (
          <div className="p-12 text-center">
            <div className="inline-block w-8 h-8 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin mb-3" />
            <p className="text-sm text-gray-400">Loading registrations…</p>
          </div>
        ) : scripError ? (
          <div className="p-8 text-center">
            <p className="text-sm text-red-500 mb-3">{scripError}</p>
            <button onClick={loadApplications} className="text-sm text-blue-600 hover:underline">Try again</button>
          </div>
        ) : applications.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <div className="text-4xl mb-3">📭</div>
            <p className="text-sm">No applications found{statusFilter || trackFilter ? ' for the selected filters' : ' yet'}.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/50">
                    <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide px-6 py-3">Applicant</th>
                    <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide px-4 py-3">Reference</th>
                    <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide px-4 py-3">Track</th>
                    <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide px-4 py-3">Status</th>
                    <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide px-4 py-3">Submitted</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {applications.map((app) => {
                    const identity = app.identity || {};
                    return (
                      <tr key={app._id} className="hover:bg-gray-50/70 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-sm font-semibold text-blue-700 flex-shrink-0">
                              {(identity.firstName?.[0] || '?')}{(identity.lastName?.[0] || '')}
                            </div>
                            <div>
                              <div className="font-medium text-gray-900">
                                {identity.firstName} {identity.lastName}
                              </div>
                              <div className="text-xs text-gray-400">{identity.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <span className="font-mono text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                            {app.referenceCode}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span className="text-gray-700">
                            {TRACK_ICONS[identity.programArea]} {identity.programArea}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge status={app.status} />
                        </td>
                        <td className="px-4 py-4 text-gray-500 text-xs whitespace-nowrap">
                          {new Date(app.submittedAt).toLocaleDateString('en-GB', {
                            day: '2-digit', month: 'short', year: 'numeric'
                          })}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <button
                            onClick={() => setSelectedApp(app)}
                            className="opacity-0 group-hover:opacity-100 text-xs text-blue-600 hover:text-blue-700 font-medium border border-blue-200 hover:border-blue-400 px-3 py-1.5 rounded-lg transition-all"
                          >
                            Review →
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
                <p className="text-xs text-gray-400">
                  Showing {(currentPage - 1) * PAGE_LIMIT + 1}–{Math.min(currentPage * PAGE_LIMIT, scripTotal)} of {scripTotal}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCurrentPage(p => p - 1)}
                    disabled={currentPage === 1}
                    className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                  >
                    ←
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).filter(p =>
                    p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1
                  ).reduce((acc, p, i, arr) => {
                    if (i > 0 && p - arr[i - 1] > 1) acc.push('…');
                    acc.push(p);
                    return acc;
                  }, []).map((p, i) =>
                    p === '…' ? (
                      <span key={`ellipsis-${i}`} className="px-2 text-gray-300 text-sm">…</span>
                    ) : (
                      <button key={p}
                        onClick={() => setCurrentPage(p)}
                        className={`w-8 h-8 text-sm rounded-lg border transition-colors ${
                          currentPage === p
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'border-gray-200 hover:bg-gray-50 text-gray-700'
                        }`}
                      >
                        {p}
                      </button>
                    )
                  )}
                  <button
                    onClick={() => setCurrentPage(p => p + 1)}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                  >
                    →
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Recent Agency Activity ── */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-semibold text-gray-900">Recent Agency Activity</h2>
          <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">View All →</button>
        </div>
        {platformLoading && <p className="text-sm text-gray-400">Loading…</p>}
        {platformError && <p className="text-sm text-red-500">{platformError}</p>}
        <div className="space-y-3">
          {recentActivity.map(activity => (
            <div key={activity.id} className="flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors">
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 bg-blue-100 rounded-full flex items-center justify-center text-xl">🏢</div>
                <div>
                  <p className="font-medium text-gray-900">{activity.agency}</p>
                  <p className="text-sm text-gray-500">{activity.guards} guards · {activity.sites} sites</p>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  ✓ {activity.status}
                </span>
                <p className="text-xs text-gray-400 mt-1">{activity.time}</p>
              </div>
            </div>
          ))}
          {!platformLoading && recentActivity.length === 0 && (
            <p className="text-sm text-gray-400">No recent activity yet.</p>
          )}
        </div>
      </div>

      {/* ── Quick Actions ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          { icon: '📊', title: 'View Reports',   desc: 'System-wide analytics' },
          { icon: '🔧', title: 'System Health',  desc: 'API & server status' },
          { icon: '💳', title: 'Billing',        desc: 'Revenue & subscriptions' },
        ].map(({ icon, title, desc }) => (
          <div key={title} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow cursor-pointer text-center">
            <div className="text-4xl mb-3">{icon}</div>
            <h3 className="font-semibold text-gray-900 mb-1">{title}</h3>
            <p className="text-sm text-gray-500">{desc}</p>
          </div>
        ))}
      </div>

      {/* ── Application detail modal ── */}
      {selectedApp && (
        <ApplicationModal
          app={selectedApp}
          onClose={() => setSelectedApp(null)}
          onStatusUpdate={handleStatusUpdate}
        />
      )}
    </div>
  );
};

export default SuperAdminDashboard;










// import React, { useState, useEffect } from 'react';
// import { superadminAPI } from '../../api/endpoints/superadmin';
// import { handleApiError } from '../../api/client';

// const SuperAdminDashboard = () => {
//   const [stats, setStats] = useState({
//     totalAgencies: 0,
//     activeGuards: 0,
//     monthlyRevenue: 0,
//     activeSOS: 0,
//   });

//   const [recentActivity, setRecentActivity] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState('');

//   useEffect(() => {
//     let isActive = true;

//     const loadDashboard = async () => {
//       try {
//         setLoading(true);
//         setError('');

//         const [dashboardData, agencies] = await Promise.all([
//           superadminAPI.getDashboard(),
//           superadminAPI.getAgencies(),
//         ]);

//         if (!isActive) return;

//         setStats({
//           totalAgencies: dashboardData?.agencies?.total || 0,
//           activeGuards: dashboardData?.guards?.active || 0,
//           monthlyRevenue: dashboardData?.revenue?.monthly || 0,
//           activeSOS: dashboardData?.sos?.active || 0,
//         });

//         const activity = (agencies || []).slice(0, 5).map((agency) => ({
//           id: agency._id,
//           agency: agency.name,
//           guards: agency.guardCount || 0,
//           sites: agency.siteCount || 0,
//           status: agency.status || 'unknown',
//           time: agency.createdAt ? new Date(agency.createdAt).toLocaleString() : 'N/A',
//         }));
//         setRecentActivity(activity);
//       } catch (err) {
//         if (!isActive) return;
//         const apiError = handleApiError(err);
//         setError(apiError.message || 'Failed to load dashboard');
//       } finally {
//         if (isActive) {
//           setLoading(false);
//         }
//       }
//     };

//     loadDashboard();

//     return () => {
//       isActive = false;
//     };
//   }, []);

//   const statCards = [
//     { label: 'Total Agencies', value: stats.totalAgencies, icon: '🏢', color: 'bg-grantsman-500', trend: 'Live' },
//     { label: 'Active Guards', value: stats.activeGuards.toLocaleString(), icon: '👮', color: 'bg-green-500', trend: 'Live' },
//     { label: 'Monthly Revenue', value: `${stats.monthlyRevenue.toLocaleString()} FCFA`, icon: '💰', color: 'bg-yellow-500', trend: 'Live' },
//     { label: 'Active SOS', value: stats.activeSOS, icon: '🚨', color: 'bg-red-500', trend: 'Requires attention' },
//   ];

//   return (
//     <div className="space-y-6">
//       {/* Page Header */}
//       <div className="flex items-center justify-between">
//         <div>
//           <h1 className="text-3xl font-bold text-gray-900">Platform Overview</h1>
//           <p className="text-gray-600 mt-1">Monitor all agencies and system health</p>
//         </div>
//         <button className="bg-grantsman-600 hover:bg-grantsman-700 text-white px-6 py-3 rounded-lg font-medium transition-colors">
//           ⚙️ System Settings
//         </button>
//       </div>

//       {/* Stats Grid */}
//       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
//         {statCards.map((stat, index) => (
//           <div key={index} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
//             <div className="flex items-center justify-between mb-4">
//               <div>
//                 <p className="text-sm text-gray-600 font-medium">{stat.label}</p>
//                 <p className="text-3xl font-bold text-gray-900 mt-2">{stat.value}</p>
//                 <p className="text-xs text-gray-500 mt-1">{stat.trend}</p>
//               </div>
//               <div className={`${stat.color} w-16 h-16 rounded-full flex items-center justify-center text-3xl shadow-lg`}>
//                 {stat.icon}
//               </div>
//             </div>
//           </div>
//         ))}
//       </div>

//       {/* Recent Agency Activity */}
//       <div className="bg-white rounded-lg shadow-md p-6">
//         <div className="flex items-center justify-between mb-6">
//           <h2 className="text-xl font-semibold text-gray-900">Recent Agency Activity</h2>
//           <button className="text-grantsman-600 hover:text-grantsman-700 text-sm font-medium">
//             View All →
//           </button>
//         </div>
//         {loading && (
//           <p className="text-sm text-gray-500">Loading recent activity...</p>
//         )}
//         {error && (
//           <p className="text-sm text-red-600">{error}</p>
//         )}
//         <div className="space-y-3">
//           {recentActivity.map((activity) => (
//             <div
//               key={activity.id}
//               className="flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
//             >
//               <div className="flex items-center space-x-4">
//                 <div className="w-12 h-12 bg-grantsman-100 rounded-full flex items-center justify-center">
//                   <span className="text-2xl">🏢</span>
//                 </div>
//                 <div>
//                   <p className="font-medium text-gray-900">{activity.agency}</p>
//                   <p className="text-sm text-gray-600">
//                     {activity.guards} guards • {activity.sites} sites
//                   </p>
//                 </div>
//               </div>
//               <div className="text-right">
//                 <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
//                   ✓ {activity.status}
//                 </span>
//                 <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
//               </div>
//             </div>
//           ))}
//           {!loading && recentActivity.length === 0 && (
//             <p className="text-sm text-gray-500">No recent activity yet.</p>
//           )}
//         </div>
//       </div>

//       {/* Quick Actions */}
//       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
//         <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow cursor-pointer">
//           <div className="text-center">
//             <div className="text-5xl mb-3">📊</div>
//             <h3 className="font-semibold text-gray-900 mb-2">View Reports</h3>
//             <p className="text-sm text-gray-600">System-wide analytics</p>
//           </div>
//         </div>
//         <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow cursor-pointer">
//           <div className="text-center">
//             <div className="text-5xl mb-3">🔧</div>
//             <h3 className="font-semibold text-gray-900 mb-2">System Health</h3>
//             <p className="text-sm text-gray-600">API & server status</p>
//           </div>
//         </div>
//         <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow cursor-pointer">
//           <div className="text-center">
//             <div className="text-5xl mb-3">💳</div>
//             <h3 className="font-semibold text-gray-900 mb-2">Billing</h3>
//             <p className="text-sm text-gray-600">Revenue & subscriptions</p>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default SuperAdminDashboard;