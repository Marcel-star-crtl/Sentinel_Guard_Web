import apiClient from '../client';

export const agencyAPI = {
  getDashboard: async () => {
    const response = await apiClient.get('/agency/dashboard');
    return response.data.data;
  },

  getAnalytics: async () => {
    const response = await apiClient.get('/agency/analytics');
    return response.data.data;
  },

  getGuards: async () => {
    const response = await apiClient.get('/agency/guards');
    return response.data.data;
  },

  createGuard: async (guardData: any) => {
    const response = await apiClient.post('/agency/guards', guardData);
    return response.data.data;
  },

  updateGuard: async (guardId: string, updates: any) => {
    const response = await apiClient.put(`/agency/guards/${guardId}`, updates);
    return response.data.data;
  },

  deleteGuard: async (guardId: string) => {
    const response = await apiClient.delete(`/agency/guards/${guardId}`);
    return response.data;
  },

  getSites: async () => {
    const response = await apiClient.get('/agency/sites');
    return response.data.data;
  },

  createSite: async (siteData: any) => {
    const response = await apiClient.post('/agency/sites', siteData);
    return response.data.data;
  },

  updateSite: async (siteId: string, updates: any) => {
    const response = await apiClient.put(`/agency/sites/${siteId}`, updates);
    return response.data.data;
  },

  deleteSite: async (siteId: string) => {
    const response = await apiClient.delete(`/agency/sites/${siteId}`);
    return response.data;
  },

  getGuardReports: async (params: any = {}) => {
    const response = await apiClient.get('/agency/reports/guards', { params });
    return response.data.data;
  },

  getGuardDetailReport: async (guardId: string, params: any = {}) => {
    const response = await apiClient.get(`/agency/reports/guards/${guardId}`, { params });
    return response.data.data;
  },

  getShiftReport: async (params: any = {}) => {
    const response = await apiClient.get('/agency/reports/shifts', { params });
    return response.data.data;
  },

  getDailyPingReports: async (params: any = {}) => {
    const response = await apiClient.get('/agency/reports/pings/daily', { params });
    return response.data.data;
  },
};
