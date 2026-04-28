import React from 'react';

const RevenuePage = () => {
  const revenueStats = [
    { label: 'Monthly Recurring Revenue', value: '1,500,000 FCFA', change: '+12%', positive: true },
    { label: 'Annual Run Rate', value: '18,000,000 FCFA', change: '+15%', positive: true },
    { label: 'Active Subscriptions', value: '24', change: '+3', positive: true },
    { label: 'Churn Rate', value: '2.1%', change: '-0.5%', positive: true },
  ];

  const topAgencies = [
    { name: 'GuardForce Pro', mrr: '106,800 FCFA', guards: 89 },
    { name: 'SecureWatch Ltd', mrr: '54,000 FCFA', guards: 45 },
    { name: 'SafeHaven Security', mrr: '40,800 FCFA', guards: 34 },
    { name: 'Elite Guards Inc', mrr: '72,000 FCFA', guards: 60 },
    { name: 'Shield Security', mrr: '48,000 FCFA', guards: 40 },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Revenue Dashboard</h1>
          <p className="text-gray-600 mt-1">Track platform monetization and growth</p>
        </div>
        <button className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center">
          <span className="mr-2">📊</span>
          Export Report
        </button>
      </div>

      {/* Revenue Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {revenueStats.map((stat, index) => (
          <div key={index} className="bg-white rounded-lg shadow-md p-6">
            <p className="text-sm text-gray-600 font-medium mb-2">{stat.label}</p>
            <p className="text-3xl font-bold text-gray-900 mb-2">{stat.value}</p>
            <p className={`text-sm font-medium ${stat.positive ? 'text-green-600' : 'text-red-600'}`}>
              {stat.positive ? '↑' : '↓'} {stat.change} vs last month
            </p>
          </div>
        ))}
      </div>

      {/* Revenue Chart Placeholder */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Revenue Trend (6 Months)</h2>
        <div className="h-64 bg-gray-100 rounded flex items-center justify-center text-gray-500">
          📈 Revenue chart visualization (Recharts integration needed)
        </div>
      </div>

      {/* Top Revenue Agencies */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Top Revenue Agencies</h2>
        <div className="space-y-3">
          {topAgencies.map((agency, index) => (
            <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 bg-grantsman-100 rounded-full flex items-center justify-center font-bold text-grantsman-600">
                  #{index + 1}
                </div>
                <div>
                  <p className="font-medium text-gray-900">{agency.name}</p>
                  <p className="text-sm text-gray-600">{agency.guards} guards</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold text-gray-900">{agency.mrr}</p>
                <p className="text-xs text-gray-500">per month</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pricing Info */}
      <div className="bg-grantsman-50 border border-grantsman-200 rounded-lg p-6">
        <h3 className="font-semibold text-grantsman-900 mb-2">Pricing Model</h3>
        <p className="text-sm text-grantsman-800">
          Current rate: <strong>1,200 FCFA per guard per month</strong>
        </p>
        <p className="text-xs text-grantsman-700 mt-1">
          Platform automatically calculates MRR based on active guards per agency
        </p>
      </div>
    </div>
  );
};

export default RevenuePage;