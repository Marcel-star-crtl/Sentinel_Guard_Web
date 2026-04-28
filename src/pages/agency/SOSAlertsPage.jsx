import React, { useEffect, useState } from 'react';
import apiClient, { handleApiError } from '../../api/client';

const SOSAlertsPage = () => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isActive = true;

    const loadAlerts = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await apiClient.get('/sos/alerts');
        const data = response.data?.data?.alerts || [];

        if (!isActive) return;
        setAlerts(data);
      } catch (err) {
        if (!isActive) return;
        const apiError = handleApiError(err);
        setError(apiError.message || 'Failed to load SOS alerts');
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadAlerts();

    return () => {
      isActive = false;
    };
  }, []);

  const handleResolve = async (alertId) => {
    try {
      const response = await apiClient.put(`/sos/${alertId}/resolve`);
      const updated = response.data?.data?.alert;
      setAlerts((prev) => prev.map((alert) => (alert._id === updated._id ? updated : alert)));
    } catch (err) {
      const apiError = handleApiError(err);
      setError(apiError.message || 'Failed to resolve alert');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">SOS Alert History</h1>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading && (
          <p className="px-6 py-4 text-sm text-gray-500">Loading SOS alerts...</p>
        )}
        {error && (
          <p className="px-6 py-4 text-sm text-red-600">{error}</p>
        )}
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Guard</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Site</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Location</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {alerts.map((alert) => {
              const lat = alert.location?.latitude;
              const lng = alert.location?.longitude;
              const status = alert.status || 'unknown';
              const statusStyles =
                status === 'active'
                  ? 'bg-red-100 text-red-800'
                  : status === 'resolved'
                  ? 'bg-green-100 text-green-800'
                  : 'bg-yellow-100 text-yellow-800';

              return (
                <tr key={alert._id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm">
                    {alert.triggeredAt ? new Date(alert.triggeredAt).toLocaleString() : 'N/A'}
                  </td>
                  <td className="px-6 py-4 font-medium">
                    {alert.guardId?.name || 'Unknown'}
                  </td>
                  <td className="px-6 py-4">{alert.siteId?.name || 'Unknown'}</td>
                  <td className="px-6 py-4 text-xs text-gray-500">
                    {lat != null && lng != null ? `${lat.toFixed(4)}, ${lng.toFixed(4)}` : 'N/A'}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-xs rounded-full ${statusStyles}`}>
                      {status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {status === 'active' ? (
                      <button
                        onClick={() => handleResolve(alert._id)}
                        className="text-grantsman-600 hover:text-grantsman-800"
                      >
                        Resolve
                      </button>
                    ) : (
                      <button className="text-gray-500 cursor-default">Resolved</button>
                    )}
                  </td>
                </tr>
              );
            })}
            {!loading && alerts.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-6 text-center text-sm text-gray-500">
                  No SOS alerts found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {!loading && alerts.every((alert) => alert.status !== 'active') && (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
          <p className="text-sm text-yellow-800">
            ⚠️ <strong>No Active SOS Alerts</strong> - All guards are currently safe
          </p>
        </div>
      )}
    </div>
  );
};

export default SOSAlertsPage;