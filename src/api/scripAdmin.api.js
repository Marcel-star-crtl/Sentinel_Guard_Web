import api from '../api/client';

export async function fetchScripApplications() {
  const res = await api.get('/scrip-admin/applications');
  return res.data;
}

export async function updateScripApplicationStatus(code, status, statusMessage, accepted) {
  const res = await api.patch(`/scrip-admin/applications/${code}/status`, { status, statusMessage, accepted });
  return res.data;
}

export async function getScripStatusByCode(code) {
  const res = await api.get(`/scrip-admin/status/${code}`);
  return res.data;
}

export async function scripLoginByCode(code) {
  const res = await api.post('/scrip-admin/login', { code });
  return res.data;
}
