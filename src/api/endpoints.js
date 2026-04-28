const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export const api = {
  // Auth
  login: (credentials) => 
    fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    }),

  // Guards
  getGuards: (agencyId) =>
    fetch(`${API_BASE_URL}/agencies/${agencyId}/guards`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
      },
    }),

  createGuard: (agencyId, guardData) =>
    fetch(`${API_BASE_URL}/agencies/${agencyId}/guards`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
      },
      body: JSON.stringify(guardData),
    }),

  // Sites
  getSites: (agencyId) =>
    fetch(`${API_BASE_URL}/agencies/${agencyId}/sites`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
      },
    }),

  // Location Tracking
  trackLocation: (guardId, locationData) =>
    fetch(`${API_BASE_URL}/location/ping`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
      },
      body: JSON.stringify({ guardId, ...locationData }),
    }),

  // SOS Alerts
  triggerSOS: (guardId, location) =>
    fetch(`${API_BASE_URL}/sos/trigger`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
      },
      body: JSON.stringify({ guardId, location }),
    }),
};