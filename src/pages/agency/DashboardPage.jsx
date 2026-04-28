import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { agencyAPI } from '../../api/endpoints/agency';
import { handleApiError } from '../../api/client';

const AgencyDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalGuards: 0,
    onDuty: 0,
    activeSites: 0,
    sosAlerts: 0,
  });

  const [recentChecks, setRecentChecks] = useState([]);
  const [guardsPerformance, setGuardsPerformance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isActive = true;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError('');

        const [dashboardData, guards] = await Promise.all([
          agencyAPI.getDashboard(),
          agencyAPI.getGuards(),
        ]);

        if (!isActive) return;

        const statsData = dashboardData?.stats || {};
        setStats({
          totalGuards: statsData.totalGuards || 0,
          onDuty: statsData.onDutyGuards || 0,
          activeSites: statsData.totalSites || 0,
          sosAlerts: statsData.activeSOS || 0,
        });

        const recent = (dashboardData?.recentCalls || []).map((call) => {
          const guardName = call.guardId?.name || call.guardId?.fullName || 'Unknown Guard';
          const siteName = call.siteId?.name || 'Unknown Site';
          const timeValue = call.answeredAt || call.scheduledAt || call.createdAt;
          const timeLabel = timeValue ? new Date(timeValue).toLocaleString() : 'N/A';
          return {
            id: call._id,
            guard: guardName,
            site: siteName,
            time: timeLabel,
            status: call.status === 'answered' ? 'verified' : call.status === 'missed' ? 'missed' : 'scheduled',
          };
        });
        setRecentChecks(recent);

        const performance = (guards || []).map((guard) => ({
          name: guard.name,
          score: guard.alertnessScore || 0,
          totalCalls: guard.totalCalls || 0,
          answered: guard.answeredCalls || 0,
        }));
        setGuardsPerformance(performance);
      } catch (err) {
        if (!isActive) return;
        const apiError = handleApiError(err);
        setError(apiError.message || 'Failed to load dashboard data');
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      isActive = false;
    };
  }, []);

  const statCards = [
    { label: 'Total Guards', value: stats.totalGuards, icon: '👮', color: 'bg-grantsman-500' },
    { label: 'On Duty Now', value: stats.onDuty, icon: '✓', color: 'bg-green-500' },
    { label: 'Active Sites', value: stats.activeSites, icon: '📍', color: 'bg-yellow-500' },
    { label: 'SOS Alerts', value: stats.sosAlerts, icon: '🚨', color: 'bg-red-500' },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg shadow-lg p-6">
        <h1 className="text-3xl font-bold mb-2">Welcome, {user?.fullName}!</h1>
        <p className="text-grantsman-100">
          {user?.agencyName} • Manage your security operations from here
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <div key={index} className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">{stat.label}</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{stat.value}</p>
              </div>
              <div className={`${stat.color} w-16 h-16 rounded-full flex items-center justify-center text-3xl shadow-lg`}>
                {stat.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Welfare Checks */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Recent Welfare Checks</h2>
            <button className="text-grantsman-600 hover:text-grantsman-700 text-sm font-medium">
              View All →
            </button>
          </div>
          {loading && (
            <p className="text-sm text-gray-500">Loading recent checks...</p>
          )}
          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}
          <div className="space-y-3">
            {recentChecks.map((check) => (
              <div
                key={check.id}
                className={`flex items-center justify-between p-3 rounded-lg ${
                  check.status === 'verified' ? 'bg-green-50' : 'bg-yellow-50'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className={`w-3 h-3 rounded-full ${
                    check.status === 'verified' ? 'bg-green-500' : 'bg-yellow-500'
                  }`}></div>
                  <div>
                    <p className="font-medium text-gray-900">{check.guard}</p>
                    <p className="text-sm text-gray-600">{check.site}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`text-xs font-medium ${
                    check.status === 'verified' ? 'text-green-700' : 'text-yellow-700'
                  }`}>
                    {check.status === 'verified' ? '✓ Verified' : '⚠ Missed'}
                  </span>
                  <p className="text-xs text-gray-500 mt-1">{check.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Guard Performance */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Guard Alertness Scores</h2>
            <button className="text-grantsman-600 hover:text-grantsman-700 text-sm font-medium">
              Full Report →
            </button>
          </div>
          <div className="space-y-4">
            {guardsPerformance.map((guard, index) => (
              <div key={index}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-900">{guard.name}</span>
                  <span className="text-sm font-bold text-gray-900">{guard.score}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      guard.score >= 95 ? 'bg-green-500' :
                      guard.score >= 85 ? 'bg-yellow-500' :
                      'bg-red-500'
                    }`}
                    style={{ width: `${guard.score}%` }}
                  ></div>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {guard.totalCalls > 0 ? `${guard.answered}/${guard.totalCalls} calls answered` : 'No call data'}
                </p>
              </div>
            ))}
            {!loading && guardsPerformance.length === 0 && (
              <p className="text-sm text-gray-500">No guard performance data yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow cursor-pointer">
          <div className="text-center">
            <div className="text-5xl mb-3">🗺️</div>
            <h3 className="font-semibold text-gray-900 mb-2">View Live Map</h3>
            <p className="text-sm text-gray-600">Track guards in real-time</p>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow cursor-pointer">
          <div className="text-center">
            <div className="text-5xl mb-3">👮</div>
            <h3 className="font-semibold text-gray-900 mb-2">Manage Guards</h3>
            <p className="text-sm text-gray-600">Add or edit guard profiles</p>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow cursor-pointer">
          <div className="text-center">
            <div className="text-5xl mb-3">📊</div>
            <h3 className="font-semibold text-gray-900 mb-2">Analytics</h3>
            <p className="text-sm text-gray-600">View detailed reports</p>
          </div>
        </div>
      </div>

      {/* Status Notice */}
      {stats.sosAlerts === 0 && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center">
          <span className="text-2xl mr-3">✓</span>
          <div>
            <p className="font-medium text-green-900">All Systems Normal</p>
            <p className="text-sm text-green-700">No active SOS alerts. All guards are safe.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AgencyDashboard;