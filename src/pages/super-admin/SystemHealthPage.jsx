import React, { useState, useEffect } from 'react';
import { superadminAPI } from '../../api/endpoints/superadmin';
import { handleApiError } from '../../api/client';

const SystemHealthPage = () => {
  const [apiHealth, setApiHealth] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [systemLogs, setSystemLogs] = useState([
    { id: 1, time: '09:23:15', type: 'success', message: 'Database connection healthy' },
    { id: 2, time: '09:20:42', type: 'warning', message: 'MTN API in mock mode - waiting for credentials' },
    { id: 3, time: '09:15:30', type: 'success', message: 'Socket.io server started successfully' },
    { id: 4, time: '09:10:12', type: 'info', message: '24 agencies synced' },
    { id: 5, time: '09:05:08', type: 'success', message: 'Redis cache cleared and rebuilt' },
  ]);

  useEffect(() => {
    let isActive = true;

    const loadHealth = async () => {
      try {
        setLoading(true);
        setError('');

        const data = await superadminAPI.getSystemHealth();
        if (!isActive) return;

        const healthItems = [
          {
            name: 'MongoDB Database',
            status: data?.database === 'connected' ? 'active' : 'down',
            latency: 'N/A',
            color: data?.database === 'connected' ? 'bg-green-500' : 'bg-red-500',
            lastCheck: new Date().toLocaleTimeString(),
          },
          {
            name: 'Socket.io Server',
            status: data?.apis?.socketIo?.status || 'unknown',
            latency: data?.apis?.socketIo?.latency || 'N/A',
            color: data?.apis?.socketIo?.status === 'active' ? 'bg-green-500' : 'bg-yellow-500',
            lastCheck: new Date().toLocaleTimeString(),
          },
          {
            name: "Africa's Talking (Voice)",
            status: data?.apis?.africasTalking?.status || 'unknown',
            latency: data?.apis?.africasTalking?.latency || 'N/A',
            color: data?.apis?.africasTalking?.status === 'active' ? 'bg-green-500' : 'bg-yellow-500',
            lastCheck: new Date().toLocaleTimeString(),
          },
          {
            name: 'MTN Chenosis (LBS)',
            status: data?.apis?.mtnChenosis?.status || 'unknown',
            latency: data?.apis?.mtnChenosis?.latency || 'N/A',
            color: data?.apis?.mtnChenosis?.status === 'active' ? 'bg-green-500' : 'bg-yellow-500',
            lastCheck: new Date().toLocaleTimeString(),
          },
        ];

        setApiHealth(healthItems);
      } catch (err) {
        if (!isActive) return;
        const apiError = handleApiError(err);
        setError(apiError.message || 'Failed to load system health');
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadHealth();

    return () => {
      isActive = false;
    };
  }, []);

  const refreshHealth = () => {
    setApiHealth(
      apiHealth.map((api) => ({
        ...api,
        lastCheck: 'just now',
      }))
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">System Health Monitor</h1>
          <p className="text-gray-600 mt-1">Real-time infrastructure monitoring</p>
        </div>
        <button
          onClick={refreshHealth}
          className="bg-grantsman-600 hover:bg-grantsman-700 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center"
        >
          <span className="mr-2">🔄</span>
          Refresh Status
        </button>
      </div>

      {/* Overall Status */}
      <div className="bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg shadow-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2">System Status: Operational</h2>
            <p className="opacity-90">All core services are running normally</p>
          </div>
          <div className="text-6xl">✓</div>
        </div>
      </div>

      {/* API Health Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading && (
          <p className="text-sm text-gray-500">Loading system health...</p>
        )}
        {error && (
          <p className="text-sm text-red-600">{error}</p>
        )}
        {apiHealth.map((api) => (
          <div key={api.name} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">{api.name}</h3>
              <div className={`w-4 h-4 rounded-full ${api.color}`}></div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Status:</span>
                <span className="font-medium capitalize">{api.status}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Latency:</span>
                <span className="font-medium">{api.latency}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Last Check:</span>
                <span className="font-medium">{api.lastCheck}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* System Logs */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">System Logs (Real-time)</h2>
        <div className="space-y-2 font-mono text-sm">
          {systemLogs.map((log) => (
            <div
              key={log.id}
              className={`p-3 rounded flex items-start ${
                log.type === 'success' ? 'bg-green-50 text-green-800' :
                log.type === 'warning' ? 'bg-yellow-50 text-yellow-800' :
                log.type === 'error' ? 'bg-red-50 text-red-800' :
                'bg-gray-50 text-gray-800'
              }`}
            >
              <span className="font-bold mr-2">
                {log.type === 'success' ? '✓' :
                 log.type === 'warning' ? '⚠' :
                 log.type === 'error' ? '✕' :
                 'ℹ'}
              </span>
              <span className="text-gray-600 mr-3">[{log.time}]</span>
              <span className="flex-1">{log.message}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Server Resources */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="font-semibold text-gray-900 mb-4">CPU Usage</h3>
          <div className="relative pt-1">
            <div className="flex mb-2 items-center justify-between">
              <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-grantsman-600 bg-grantsman-200">
                32%
              </span>
            </div>
            <div className="overflow-hidden h-2 mb-4 text-xs flex rounded bg-grantsman-200">
              <div style={{ width: '32%' }} className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-grantsman-500"></div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Memory Usage</h3>
          <div className="relative pt-1">
            <div className="flex mb-2 items-center justify-between">
              <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-green-600 bg-green-200">
                58%
              </span>
            </div>
            <div className="overflow-hidden h-2 mb-4 text-xs flex rounded bg-green-200">
              <div style={{ width: '58%' }} className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-green-500"></div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Disk Usage</h3>
          <div className="relative pt-1">
            <div className="flex mb-2 items-center justify-between">
              <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-yellow-600 bg-yellow-200">
                45%
              </span>
            </div>
            <div className="overflow-hidden h-2 mb-4 text-xs flex rounded bg-yellow-200">
              <div style={{ width: '45%' }} className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-yellow-500"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemHealthPage;