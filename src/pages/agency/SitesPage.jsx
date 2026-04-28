
// ===== src/pages/agency/SitesPage.jsx =====
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { GoogleMap, useJsApiLoader, MarkerF, CircleF } from '@react-google-maps/api';
import { useNotification } from '../../contexts/NotificationContext';
import { agencyAPI } from '../../api/endpoints/agency';
import { handleApiError } from '../../api/client';

const GOOGLE_MAPS_API_KEY = 'AIzaSyCl6oLYgyeDerXyC7aK8pU367Foga0Q_24';
const MAP_CONTAINER_STYLE = { width: '100%', height: '100%', borderRadius: '0.5rem' };
const DEFAULT_CENTER = { lat: 4.0511, lng: 9.7679 };
const MAP_OPTIONS = {
  streetViewControl: false,
  fullscreenControl: true,
  mapTypeControl: true,
};

const SitesPage = () => {
  const { addNotification } = useNotification();
  const { isLoaded, loadError } = useJsApiLoader({ googleMapsApiKey: GOOGLE_MAPS_API_KEY });
  const [showModal, setShowModal] = useState(false);
  const [editingSite, setEditingSite] = useState(null);
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    latitude: '',
    longitude: '',
    geofenceRadius: '',
  });

  const parsedLatitude = parseFloat(formData.latitude);
  const parsedLongitude = parseFloat(formData.longitude);
  const hasValidCoordinates = Number.isFinite(parsedLatitude) && Number.isFinite(parsedLongitude);
  const geofenceRadius = Number(formData.geofenceRadius) > 0 ? Number(formData.geofenceRadius) : 50;

  const selectedPosition = useMemo(() => {
    if (!hasValidCoordinates) return null;
    return { lat: parsedLatitude, lng: parsedLongitude };
  }, [hasValidCoordinates, parsedLatitude, parsedLongitude]);

  const mapCenter = selectedPosition || DEFAULT_CENTER;

  useEffect(() => {
    let isActive = true;

    const loadSites = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await agencyAPI.getSites();
        if (!isActive) return;
        setSites(data || []);
      } catch (err) {
        if (!isActive) return;
        const apiError = handleApiError(err);
        setError(apiError.message || 'Failed to load sites');
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadSites();

    return () => {
      isActive = false;
    };
  }, []);

  const resetForm = useCallback(() => {
    setFormData({ name: '', address: '', latitude: '', longitude: '', geofenceRadius: '' });
  }, []);

  const openCreateModal = useCallback(() => {
    setEditingSite(null);
    resetForm();
    setShowModal(true);
  }, [resetForm]);

  const closeModal = useCallback(() => {
    setShowModal(false);
    setEditingSite(null);
    resetForm();
  }, [resetForm]);

  const openEditModal = useCallback((site) => {
    const latitude = Number(site.latitude ?? site.lat ?? '');
    const longitude = Number(site.longitude ?? site.lng ?? '');
    setEditingSite(site);
    setFormData({
      name: site.name ?? '',
      address: site.address ?? '',
      latitude: Number.isFinite(latitude) ? latitude.toFixed(6) : '',
      longitude: Number.isFinite(longitude) ? longitude.toFixed(6) : '',
      geofenceRadius: site.geofenceRadius ? String(site.geofenceRadius) : '',
    });
    setShowModal(true);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!hasValidCoordinates) {
      addNotification('Please pick a valid location on the map', 'error');
      return;
    }

    try {
      const payload = {
        name: formData.name,
        address: formData.address,
        latitude: parsedLatitude,
        longitude: parsedLongitude,
        geofenceRadius,
      };

      if (editingSite?._id) {
        const updated = await agencyAPI.updateSite(editingSite._id, payload);
        setSites((prevSites) => prevSites.map((site) => (site._id === editingSite._id ? updated : site)));
        addNotification(`Site "${updated.name}" updated successfully!`, 'success');
      } else {
        const created = await agencyAPI.createSite(payload);
        setSites((prevSites) => [created, ...prevSites]);
        addNotification(`Site "${created.name}" created successfully!`, 'success');
      }

      closeModal();
    } catch (err) {
      const apiError = handleApiError(err);
      addNotification(apiError.message || `Failed to ${editingSite?._id ? 'update' : 'create'} site`, 'error');
    }
  };

  const handleDelete = async (siteId) => {
    if (!window.confirm('Are you sure you want to delete this site?')) {
      return;
    }

    try {
      await agencyAPI.deleteSite(siteId);
      setSites(sites.filter((site) => site._id !== siteId));
      addNotification('Site deleted successfully', 'success');
    } catch (err) {
      const apiError = handleApiError(err);
      addNotification(apiError.message || 'Failed to delete site', 'error');
    }
  };

  const updateCoordinates = useCallback((lat, lng) => {
    setFormData((prev) => ({
      ...prev,
      latitude: lat.toFixed(6),
      longitude: lng.toFixed(6),
    }));
  }, []);

  const handleMapClick = useCallback((event) => {
    const lat = event.latLng?.lat();
    const lng = event.latLng?.lng();
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    updateCoordinates(lat, lng);
  }, [updateCoordinates]);

  const handleMarkerDragEnd = useCallback((event) => {
    const lat = event.latLng?.lat();
    const lng = event.latLng?.lng();
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    updateCoordinates(lat, lng);
  }, [updateCoordinates]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Site Management</h1>
        <button onClick={openCreateModal} className="bg-grantsman-600 hover:bg-grantsman-700 text-white px-6 py-3 rounded-lg">
          + Add Site
        </button>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        {loading && (
          <p className="px-6 py-4 text-sm text-gray-500">Loading sites...</p>
        )}
        {error && (
          <p className="px-6 py-4 text-sm text-red-600">{error}</p>
        )}
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Site Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Address</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Geofence</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Guards</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {sites.map(site => (
              <tr key={site._id} className="hover:bg-gray-50">
                <td className="px-6 py-4 font-medium">{site.name}</td>
                <td className="px-6 py-4">{site.address}</td>
                <td className="px-6 py-4">{site.geofenceRadius}m radius</td>
                <td className="px-6 py-4">{site.assignedGuards?.length || 0} guards</td>
                <td className="px-6 py-4">
                  <button onClick={() => openEditModal(site)} className="text-grantsman-600 hover:text-grantsman-800 mr-3">Edit</button>
                  <button
                    onClick={() => handleDelete(site._id)}
                    className="text-red-600 hover:text-red-800"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {!loading && sites.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-6 text-center text-sm text-gray-500">
                  No sites found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl">
            <h3 className="text-xl font-bold mb-4">{editingSite ? 'Edit Site' : 'Add New Site'}</h3>
            <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Site Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="border rounded px-3 py-2"
                required
              />
              <input
                type="text"
                placeholder="Address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="col-span-2 border rounded px-3 py-2"
                required
              />
              <input
                type="number"
                placeholder="Latitude"
                step="0.0001"
                value={formData.latitude}
                onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                className="border rounded px-3 py-2"
                required
              />
              <input
                type="number"
                placeholder="Longitude"
                step="0.0001"
                value={formData.longitude}
                onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                className="border rounded px-3 py-2"
                required
              />
              <input
                type="number"
                placeholder="Radius (meters)"
                value={formData.geofenceRadius}
                onChange={(e) => setFormData({ ...formData, geofenceRadius: e.target.value })}
                className="col-span-2 border rounded px-3 py-2"
              />
            <div className="col-span-2 mt-2">
              <p className="text-xs text-gray-500 mb-2">Click on the map or drag the marker to set site coordinates.</p>
            </div>
            <div className="col-span-2 h-64 rounded overflow-hidden border border-gray-200">
              {loadError && (
                <div className="h-full w-full bg-red-50 text-red-700 flex items-center justify-center text-sm px-4 text-center">
                  Google Maps failed to load. Check your API key and internet connection.
                </div>
              )}
              {!loadError && !isLoaded && (
                <div className="h-full w-full bg-gray-100 text-gray-600 flex items-center justify-center text-sm">
                  Loading map...
                </div>
              )}
              {!loadError && isLoaded && (
                <GoogleMap
                  mapContainerStyle={MAP_CONTAINER_STYLE}
                  center={mapCenter}
                  zoom={hasValidCoordinates ? 16 : 6}
                  onClick={handleMapClick}
                  options={MAP_OPTIONS}
                >
                  {selectedPosition && (
                    <>
                      <MarkerF
                        position={selectedPosition}
                        draggable
                        onDragEnd={handleMarkerDragEnd}
                      />
                      <CircleF
                        center={selectedPosition}
                        radius={geofenceRadius}
                        options={{ clickable: false }}
                      />
                    </>
                  )}
                </GoogleMap>
              )}
            </div>
            <div className="col-span-2 flex justify-end space-x-3 mt-6">
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2 border rounded"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 bg-grantsman-600 text-white rounded">
                {editingSite ? 'Save Changes' : 'Create Site'}
              </button>
            </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SitesPage;
