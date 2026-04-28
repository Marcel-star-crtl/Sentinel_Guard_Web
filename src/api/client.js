import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const apiClient = axios.create({
	baseURL: API_BASE_URL,
	headers: {
		'Content-Type': 'application/json',
	},
});

apiClient.interceptors.request.use((config) => {
	const accessToken = localStorage.getItem('accessToken');
	const legacyToken = localStorage.getItem('auth_token');
	const token = accessToken || legacyToken;

	if (token) {
		config.headers.Authorization = `Bearer ${token}`;
	}

	if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
		delete config.headers['Content-Type'];
	}

	return config;
});

export const handleApiError = (error) => {
	const response = error?.response;
	const rawMessage =
		response?.data?.message ||
		response?.data?.error ||
		error?.message ||
		'Unexpected API error';

	const message =
		typeof rawMessage === 'string'
			? rawMessage
			: rawMessage?.message ||
				rawMessage?.error ||
				'Unexpected API error';

	return {
		message,
		status: response?.status,
		data: response?.data,
	};
};

export default apiClient;
