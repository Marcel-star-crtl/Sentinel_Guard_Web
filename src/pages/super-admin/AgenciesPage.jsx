import React, { useState, useEffect } from 'react';
import { useNotification } from '../../contexts/NotificationContext';
import { superadminAPI } from '../../api/endpoints/superadmin';
import { handleApiError } from '../../api/client';

const AgenciesPage = () => {
  const { addNotification } = useNotification();
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [agencies, setAgencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    adminName: '',
    email: '',
    password: '',
    phone: '',
    address: '',
  });

  useEffect(() => {
    let isActive = true;

    const loadAgencies = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await superadminAPI.getAgencies();
        if (!isActive) return;
        setAgencies(data || []);
      } catch (err) {
        if (!isActive) return;
        const apiError = handleApiError(err);
        setError(apiError.message || 'Failed to load agencies');
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadAgencies();

    return () => {
      isActive = false;
    };
  }, []);

  const filteredAgencies = agencies.filter(
    (agency) =>
      agency.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      agency.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await superadminAPI.createAgency({
        name: formData.name,
        adminName: formData.adminName,
        email: formData.email,
        adminPassword: formData.password,
        phone: formData.phone,
        address: formData.address,
      });

      const createdAgency = response.data;
      setAgencies([createdAgency, ...agencies]);
      setShowModal(false);
      setFormData({ name: '', adminName: '', email: '', password: '', phone: '', address: '' });
      addNotification(`Agency "${formData.name}" created successfully!`, 'success');

      if (response.tempPassword) {
        addNotification(`Temporary password: ${response.tempPassword}`, 'info');
      }
    } catch (err) {
      const apiError = handleApiError(err);
      addNotification(apiError.message || 'Failed to create agency', 'error');
    }
  };

  const toggleStatus = async (id) => {
    try {
      const response = await superadminAPI.toggleAgencyStatus(id);
      const updated = response.data;
      setAgencies(
        agencies.map((agency) =>
          agency._id === updated._id ? updated : agency
        )
      );
      addNotification('Agency status updated', 'success');
    } catch (err) {
      const apiError = handleApiError(err);
      addNotification(apiError.message || 'Failed to update agency status', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Agency Management</h1>
          <p className="text-gray-600 mt-1">Manage all security agencies on the platform</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-grantsman-600 hover:bg-grantsman-700 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center"
        >
          <span className="text-xl mr-2">+</span>
          Add Agency
        </button>
      </div>

      {/* Search & Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-2">
          <input
            type="text"
            placeholder="Search agencies..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div className="bg-white rounded-lg shadow p-4 text-center">
          <p className="text-2xl font-bold text-grantsman-600">{agencies.length}</p>
          <p className="text-sm text-gray-600">Total Agencies</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4 text-center">
          <p className="text-2xl font-bold text-green-600">
            {agencies.filter((a) => a.status === 'active').length}
          </p>
          <p className="text-sm text-gray-600">Active</p>
        </div>
      </div>

      {/* Agencies Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading && (
          <p className="px-6 py-4 text-sm text-gray-500">Loading agencies...</p>
        )}
        {error && (
          <p className="px-6 py-4 text-sm text-red-600">{error}</p>
        )}
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Agency
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Admin
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Guards
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Sites
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                MRR
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredAgencies.map((agency) => (
              <tr key={agency._id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div>
                    <p className="font-medium text-gray-900">{agency.name}</p>
                    <p className="text-sm text-gray-500">{agency.email}</p>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div>
                    <p className="text-sm text-gray-900">{agency.adminName}</p>
                    <p className="text-sm text-gray-500">{agency.phone}</p>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{agency.guardCount || 0}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{agency.siteCount || 0}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {agency.mrr ? `${agency.mrr.toLocaleString()} FCFA` : '0 FCFA'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span
                    className={`px-3 py-1 text-xs font-medium rounded-full ${
                      agency.status === 'active'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {agency.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm space-x-3">
                  <button className="text-grantsman-600 hover:text-grantsman-800 font-medium">View</button>
                  <button
                    onClick={() => toggleStatus(agency._id)}
                    className={`${
                      agency.status === 'active'
                        ? 'text-red-600 hover:text-red-800'
                        : 'text-green-600 hover:text-green-800'
                    } font-medium`}
                  >
                    {agency.status === 'active' ? 'Suspend' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
            {!loading && filteredAgencies.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-6 text-center text-sm text-gray-500">
                  No agencies found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Create Agency Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Add New Agency</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                placeholder="Agency Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                required
              />
              <input
                type="text"
                placeholder="Admin Name"
                value={formData.adminName}
                onChange={(e) => setFormData({ ...formData, adminName: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                required
              />
              <input
                type="email"
                placeholder="Admin Email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                required
              />
              <input
                type="password"
                placeholder="Admin Password (default: admin123)"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="tel"
                placeholder="Phone Number"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                required
              />
              <input
                type="text"
                placeholder="Address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-grantsman-600 text-white rounded-lg hover:bg-grantsman-700 transition-colors"
                >
                  Create Agency
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AgenciesPage;
