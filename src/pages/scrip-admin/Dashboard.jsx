import React, { useEffect, useState } from 'react';
import { fetchScripApplications, updateScripApplicationStatus } from '../../api/scripAdmin.api';

export default function ScripAdminDashboard() {
  const [apps, setApps] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchScripApplications()
      .then(setApps)
      .catch(() => setError('Failed to load applications.'))
      .finally(() => setLoading(false));
  }, []);

  const handleStatusChange = async (code, status, accepted) => {
    try {
      await updateScripApplicationStatus(code, status, '', accepted);
      setApps(apps => apps.map(app => app.referenceCode === code ? { ...app, status, accepted } : app));
    } catch {
      alert('Failed to update status');
    }
  };

  if (loading) return <div>Loading applications…</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="scrip-admin-dashboard">
      <h1>SCRIP Admin Dashboard</h1>
      <table>
        <thead>
          <tr>
            <th>Reference Code</th>
            <th>Name</th>
            <th>Email</th>
            <th>Status</th>
            <th>Accepted</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {apps.map(app => (
            <tr key={app.referenceCode}>
              <td>{app.referenceCode}</td>
              <td>{app.identity?.firstName} {app.identity?.lastName}</td>
              <td>{app.identity?.email}</td>
              <td>{app.status}</td>
              <td>{app.accepted ? 'Yes' : 'No'}</td>
              <td>
                <button onClick={() => handleStatusChange(app.referenceCode, 'Accepted', true)}>Accept</button>
                <button onClick={() => handleStatusChange(app.referenceCode, 'Rejected', false)}>Reject</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
