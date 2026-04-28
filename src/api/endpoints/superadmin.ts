import apiClient from '../client';

export const superadminAPI = {
  getDashboard: async () => {
    const response = await apiClient.get('/superadmin/dashboard');
    return response.data.data;
  },

  getAgencies: async () => {
    const response = await apiClient.get('/superadmin/agencies');
    return response.data.data;
  },

  createAgency: async (agencyData: any) => {
    const response = await apiClient.post('/superadmin/agencies', agencyData);
    return response.data;
  },

  toggleAgencyStatus: async (agencyId: string) => {
    const response = await apiClient.patch(`/superadmin/agencies/${agencyId}/toggle-status`);
    return response.data;
  },

  getSystemHealth: async () => {
    const response = await apiClient.get('/superadmin/system-health');
    return response.data.data;
  },
};
