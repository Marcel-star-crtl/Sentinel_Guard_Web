import React, { useState, useEffect } from 'react';
import { useNotification } from '../../contexts/NotificationContext';
import { agencyAPI } from '../../api/endpoints/agency';
import { handleApiError } from '../../api/client';

const GuardsPage = () => {
  const { addNotification } = useNotification();
  const [showModal, setShowModal] = useState(false);
  const [editingGuard, setEditingGuard] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDevice, setFilterDevice] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const [guards, setGuards] = useState([]);
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    device: 'smartphone',
    assignedSiteId: '',
    shiftStart: '18:00',
    shiftEnd: '06:00',
  });

  useEffect(() => {
    let isActive = true;

    const loadData = async () => {
      try {
        setLoading(true);
        setError('');

        const [guardsData, sitesData] = await Promise.all([
          agencyAPI.getGuards(),
          agencyAPI.getSites(),
        ]);

        if (!isActive) return;

        setGuards(guardsData || []);
        setSites(sitesData || []);
      } catch (err) {
        if (!isActive) return;
        const apiError = handleApiError(err);
        setError(apiError.message || 'Failed to load guards');
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      isActive = false;
    };
  }, []);

  const filteredGuards = guards.filter((guard) => {
    const matchesSearch =
      guard.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      guard.phone.includes(searchTerm);
    const matchesDevice = filterDevice === 'all' || guard.device === filterDevice;
    const matchesStatus = filterStatus === 'all' || guard.status === filterStatus;
    return matchesSearch && matchesDevice && matchesStatus;
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingGuard) {
        const updatedGuard = await agencyAPI.updateGuard(editingGuard._id, {
          name: formData.name,
          phone: formData.phone,
          device: formData.device,
          assignedSiteId: formData.assignedSiteId || null,
          shiftStart: formData.shiftStart,
          shiftEnd: formData.shiftEnd,
        });

        setGuards(
          guards.map((guard) =>
            guard._id === updatedGuard._id ? updatedGuard : guard
          )
        );
        addNotification(`Guard "${formData.name}" updated successfully!`, 'success');
      } else {
        const createdGuard = await agencyAPI.createGuard({
          name: formData.name,
          phone: formData.phone,
          email: formData.email,
          password: formData.password,
          device: formData.device,
          assignedSiteId: formData.assignedSiteId || null,
          shiftStart: formData.shiftStart,
          shiftEnd: formData.shiftEnd,
        });

        setGuards([createdGuard, ...guards]);
        addNotification(`Guard "${formData.name}" added successfully!`, 'success');
      }

      setShowModal(false);
      setEditingGuard(null);
      resetForm();
    } catch (err) {
      const apiError = handleApiError(err);
      addNotification(apiError.message || 'Failed to save guard', 'error');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      email: '',
      password: '',
      device: 'smartphone',
      assignedSiteId: '',
      shiftStart: '18:00',
      shiftEnd: '06:00',
    });
  };

  const handleEdit = (guard) => {
    setEditingGuard(guard);
    setFormData({
      name: guard.name,
      phone: guard.phone,
      email: '',
      password: '',
      device: guard.device,
      assignedSiteId: guard.assignedSiteId?._id || '',
      shiftStart: guard.shiftStart,
      shiftEnd: guard.shiftEnd,
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to remove this guard?')) {
      try {
        await agencyAPI.deleteGuard(id);
        setGuards(guards.filter((g) => g._id !== id));
        addNotification('Guard removed successfully', 'success');
      } catch (err) {
        const apiError = handleApiError(err);
        addNotification(apiError.message || 'Failed to remove guard', 'error');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Guard Management</h1>
          <p className="text-gray-600 mt-1">Manage your security personnel</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setEditingGuard(null);
            setShowModal(true);
          }}
          className="bg-grantsman-600 hover:bg-grantsman-700 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center"
        >
          <span className="text-xl mr-2">+</span>
          Add Guard
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-2">
          <input
            type="text"
            placeholder="Search by name or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <select
          value={filterDevice}
          onChange={(e) => setFilterDevice(e.target.value)}
          className="border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">All Devices</option>
          <option value="smartphone">📱 Smartphone</option>
          <option value="button-phone">📞 Button Phone</option>
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">All Status</option>
          <option value="on-duty">On Duty</option>
          <option value="off-duty">Off Duty</option>
        </select>
      </div>

      {/* Guards Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading && (
          <p className="px-6 py-4 text-sm text-gray-500">Loading guards...</p>
        )}
        {error && (
          <p className="px-6 py-4 text-sm text-red-600">{error}</p>
        )}
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Phone
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Device
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Assigned Site
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Shift
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Score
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
            {filteredGuards.map((guard) => (
              <tr key={guard._id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">
                  {guard.name}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                  {guard.phone}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span
                    className={`px-2 py-1 text-xs font-medium rounded-full ${
                      guard.device === 'smartphone'
                        ? 'bg-grantsman-100 text-grantsman-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {guard.device === 'smartphone' ? '📱 Smart' : '📞 Basic'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {guard.assignedSiteId?.name || 'Unassigned'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                  {guard.shiftStart} - {guard.shiftEnd}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="w-16 h-2 bg-gray-200 rounded-full mr-2">
                      <div
                        className={`h-2 rounded-full ${
                          guard.alertnessScore >= 95
                            ? 'bg-green-500'
                            : guard.alertnessScore >= 85
                            ? 'bg-yellow-500'
                            : 'bg-red-500'
                        }`}
                        style={{ width: `${guard.alertnessScore}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium text-gray-900">
                      {guard.alertnessScore}%
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span
                    className={`px-2 py-1 text-xs font-medium rounded-full ${
                      guard.status === 'on-duty'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {guard.status === 'on-duty' ? '✓ On Duty' : 'Off Duty'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm space-x-3">
                  <button
                    onClick={() => handleEdit(guard)}
                    className="text-grantsman-600 hover:text-grantsman-800 font-medium"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(guard._id)}
                    className="text-red-600 hover:text-red-800 font-medium"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
            {!loading && filteredGuards.length === 0 && (
              <tr>
                <td colSpan={8} className="px-6 py-6 text-center text-sm text-gray-500">
                  No guards found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Create/Edit Guard Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              {editingGuard ? 'Edit Guard' : 'Add New Guard'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                placeholder="Full Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                required
              />
              <input
                type="tel"
                placeholder="Phone Number (e.g., +237670123456)"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                required
              />
              {!editingGuard && (
                <>
                  <input
                    type="email"
                    placeholder="Email (optional)"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="password"
                    placeholder="Password (optional)"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                  />
                </>
              )}
              <select
                value={formData.device}
                onChange={(e) => setFormData({ ...formData, device: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
              >
                <option value="smartphone">📱 Smartphone (GPS Tracking)</option>
                <option value="button-phone">📞 Button Phone (LBS Tracking)</option>
              </select>
              <select
                value={formData.assignedSiteId}
                onChange={(e) => setFormData({ ...formData, assignedSiteId: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select Site</option>
                {sites.map((site) => (
                  <option key={site._id} value={site._id}>
                    {site.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Shift Start
                  </label>
                  <input
                    type="time"
                    value={formData.shiftStart}
                    onChange={(e) => setFormData({ ...formData, shiftStart: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Shift End
                  </label>
                  <input
                    type="time"
                    value={formData.shiftEnd}
                    onChange={(e) => setFormData({ ...formData, shiftEnd: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingGuard(null);
                    resetForm();
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-grantsman-600 text-white rounded-lg hover:bg-grantsman-700 transition-colors"
                >
                  {editingGuard ? 'Update Guard' : 'Add Guard'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default GuardsPage;