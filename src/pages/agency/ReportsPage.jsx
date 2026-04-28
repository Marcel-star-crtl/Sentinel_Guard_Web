import React, { useEffect, useMemo, useState } from 'react';
import { agencyAPI } from '../../api/endpoints/agency';
import { handleApiError } from '../../api/client';

const initialFilters = {
  from: '',
  to: '',
  guardId: '',
  status: '',
  shiftStart: '',
  shiftEnd: '',
  search: '',
};

const formatDateTime = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString();
};

const downloadCSV = (filename, rows) => {
  if (!rows.length) return;
  const keys = Object.keys(rows[0]);
  const escaped = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const csv = [keys.join(','), ...rows.map((row) => keys.map((key) => escaped(row[key])).join(','))].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const ReportsPage = () => {
  const [reportType, setReportType] = useState('guard-summary');
  const [filters, setFilters] = useState(initialFilters);
  const [guards, setGuards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [rows, setRows] = useState([]);
  const [detailReport, setDetailReport] = useState(null);

  useEffect(() => {
    let active = true;

    const loadGuards = async () => {
      try {
        const data = await agencyAPI.getGuards();
        if (active) setGuards(data || []);
      } catch (e) {
        if (!active) return;
        const apiError = handleApiError(e);
        setError(apiError.message || 'Failed to load guards list');
      }
    };

    loadGuards();
    return () => {
      active = false;
    };
  }, []);

  const normalizedFilters = useMemo(() => {
    const payload = {};
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== '' && value != null) payload[key] = value;
    });
    return payload;
  }, [filters]);

  const generateReport = async () => {
    try {
      setLoading(true);
      setError('');
      setRows([]);
      setDetailReport(null);

      if (reportType === 'guard-summary') {
        const data = await agencyAPI.getGuardReports(normalizedFilters);
        setRows(data?.rows || []);
        return;
      }

      if (reportType === 'guard-detail') {
        if (!filters.guardId) {
          setError('Select a guard for detailed report');
          return;
        }
        const data = await agencyAPI.getGuardDetailReport(filters.guardId, normalizedFilters);
        setDetailReport(data);
        setRows(data?.pings || []);
        return;
      }

      if (reportType === 'shift') {
        if (!filters.shiftStart || !filters.shiftEnd) {
          setError('shiftStart and shiftEnd are required for shift report');
          return;
        }
        const data = await agencyAPI.getShiftReport(normalizedFilters);
        setRows(data?.rows || []);
        return;
      }

      if (reportType === 'daily-pings') {
        const data = await agencyAPI.getDailyPingReports(normalizedFilters);
        setRows(data?.rows || []);
      }
    } catch (e) {
      const apiError = handleApiError(e);
      setError(apiError.message || 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const exportCurrent = () => {
    if (reportType === 'guard-detail' && detailReport) {
      downloadCSV('guard-detail-pings.csv', (detailReport.pings || []).map((row) => ({
        timestamp: row.timestamp,
        latitude: row.latitude,
        longitude: row.longitude,
        accuracy: row.accuracy,
        withinGeofence: row.withinGeofence,
      })));
      return;
    }
    downloadCSV(`${reportType}-report.csv`, rows);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Detailed Reports</h1>
        <p className="text-sm text-gray-500 mt-1">Generate guard, shift, and daily ping reports with filters and CSV export.</p>
      </div>

      <div className="bg-white rounded-lg shadow p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select className="border rounded px-3 py-2" value={reportType} onChange={(e) => setReportType(e.target.value)}>
            <option value="guard-summary">Guard Summary Report</option>
            <option value="guard-detail">Individual Guard Detail</option>
            <option value="shift">Guards by Shift</option>
            <option value="daily-pings">Daily Ping Report</option>
          </select>

          <input type="date" className="border rounded px-3 py-2" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} />
          <input type="date" className="border rounded px-3 py-2" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} />
          <input type="text" placeholder="Search guard name" className="border rounded px-3 py-2" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select className="border rounded px-3 py-2" value={filters.guardId} onChange={(e) => setFilters({ ...filters, guardId: e.target.value })}>
            <option value="">All guards</option>
            {guards.map((guard) => (
              <option key={guard._id} value={guard._id}>{guard.name}</option>
            ))}
          </select>

          <select className="border rounded px-3 py-2" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">All statuses</option>
            <option value="on-duty">On duty</option>
            <option value="off-duty">Off duty</option>
          </select>

          <input type="text" placeholder="Shift start (e.g. 18:00)" className="border rounded px-3 py-2" value={filters.shiftStart} onChange={(e) => setFilters({ ...filters, shiftStart: e.target.value })} />
          <input type="text" placeholder="Shift end (e.g. 06:00)" className="border rounded px-3 py-2" value={filters.shiftEnd} onChange={(e) => setFilters({ ...filters, shiftEnd: e.target.value })} />
        </div>

        <div className="flex gap-3">
          <button onClick={generateReport} className="bg-grantsman-600 hover:bg-grantsman-700 text-white px-4 py-2 rounded" disabled={loading}>
            {loading ? 'Generating...' : 'Generate Report'}
          </button>
          <button onClick={exportCurrent} className="border border-gray-300 hover:bg-gray-50 px-4 py-2 rounded" disabled={!rows.length && !detailReport}>
            Export CSV
          </button>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>

      {reportType === 'guard-detail' && detailReport && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-3">Guard Detail: {detailReport.guard?.name}</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm mb-4">
            <div className="bg-gray-50 rounded p-3"><span className="text-gray-500">Total Pings</span><p className="font-semibold">{detailReport.summary?.totalPings || 0}</p></div>
            <div className="bg-gray-50 rounded p-3"><span className="text-gray-500">Response Rate</span><p className="font-semibold">{detailReport.summary?.responseRate || 0}%</p></div>
            <div className="bg-gray-50 rounded p-3"><span className="text-gray-500">Missed Calls</span><p className="font-semibold">{detailReport.summary?.missedCalls || 0}</p></div>
            <div className="bg-gray-50 rounded p-3"><span className="text-gray-500">SOS Alerts</span><p className="font-semibold">{detailReport.summary?.totalSOS || 0}</p></div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow overflow-auto">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              {(rows[0] ? Object.keys(rows[0]) : ['No data']).map((key) => (
                <th key={key} className="px-4 py-3 text-left font-medium text-gray-600 uppercase tracking-wider">{key}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.length === 0 && (
              <tr>
                <td className="px-4 py-4 text-gray-500" colSpan={8}>No report data yet. Apply filters and generate report.</td>
              </tr>
            )}
            {rows.map((row, index) => (
              <tr key={index} className="hover:bg-gray-50">
                {Object.keys(rows[0] || {}).map((key) => {
                  const value = row[key];
                  const display = key.toLowerCase().includes('date') || key.toLowerCase().includes('ping') && key.toLowerCase().includes('at')
                    ? formatDateTime(value)
                    : value;
                  return <td key={key} className="px-4 py-3 whitespace-nowrap">{display ?? '-'}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ReportsPage;
