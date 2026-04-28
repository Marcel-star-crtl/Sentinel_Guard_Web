import React, { useEffect, useState } from 'react';
import { agencyAPI } from '../../api/endpoints/agency';
import { handleApiError } from '../../api/client';

const AnalyticsPage = () => {
  const [stats, setStats] = useState({
    responseRate: 0,
    totalCalls: 0,
    answeredCalls: 0,
    missedCalls: 0,
    avgAlertness: 0,
    totalGuards: 0,
    totalSites: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isActive = true;

    const loadAnalytics = async () => {
      try {
        setLoading(true);
        setError('');

        const data = await agencyAPI.getAnalytics();
        if (!isActive) return;

        setStats({
          responseRate: data?.responseRate || 0,
          totalCalls: data?.totalCalls || 0,
          answeredCalls: data?.answeredCalls || 0,
          missedCalls: data?.missedCalls || 0,
          avgAlertness: data?.avgAlertness || 0,
          totalGuards: data?.totalGuards || 0,
          totalSites: data?.totalSites || 0,
        });
      } catch (err) {
        if (!isActive) return;
        const apiError = handleApiError(err);
        setError(apiError.message || 'Failed to load analytics');
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadAnalytics();

    return () => {
      isActive = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">Performance Analytics</h1>
      <div className="bg-white rounded-lg shadow p-6">
        <p className="text-gray-600">
          Analytics dashboard with welfare call response rates, guard performance scores, and site coverage metrics.
        </p>
        {loading && (
          <p className="mt-4 text-sm text-gray-500">Loading analytics...</p>
        )}
        {error && (
          <p className="mt-4 text-sm text-red-600">{error}</p>
        )}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-grantsman-50 p-4 rounded text-center">
            <p className="text-sm text-gray-600">Avg Response Rate</p>
            <p className="text-2xl font-bold text-grantsman-600">{stats.responseRate}%</p>
          </div>
          <div className="bg-green-50 p-4 rounded text-center">
            <p className="text-sm text-gray-600">Total Welfare Calls</p>
            <p className="text-2xl font-bold text-green-600">{stats.totalCalls}</p>
          </div>
          <div className="bg-yellow-50 p-4 rounded text-center">
            <p className="text-sm text-gray-600">Missed Calls</p>
            <p className="text-2xl font-bold text-yellow-600">{stats.missedCalls}</p>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-purple-50 p-4 rounded text-center">
            <p className="text-sm text-gray-600">Avg Alertness Score</p>
            <p className="text-2xl font-bold text-purple-600">{stats.avgAlertness}%</p>
          </div>
          <div className="bg-indigo-50 p-4 rounded text-center">
            <p className="text-sm text-gray-600">Total Guards</p>
            <p className="text-2xl font-bold text-indigo-600">{stats.totalGuards}</p>
          </div>
          <div className="bg-teal-50 p-4 rounded text-center">
            <p className="text-sm text-gray-600">Total Sites</p>
            <p className="text-2xl font-bold text-teal-600">{stats.totalSites}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;

