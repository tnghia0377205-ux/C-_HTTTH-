import api from './api.js';

export const getDashboardAPI = async () => {
    const response = await api.get('/dashboard');
    return response.data;
};

export const getNotificationsAPI = async () => {
    const response = await api.get('/notifications');
    return response.data;
};

export const markNotificationReadAPI = async (id) => {
    const response = await api.patch(`/notifications/${id}/read`);
    return response.data;
};

export const markAllNotificationsReadAPI = async () => {
    const response = await api.patch('/notifications/read-all');
    return response.data;
};

export const getAuditLogsAPI = async (params = {}) => {
    const response = await api.get('/audit-logs', { params });
    return response.data;
};

export const verifyCertificateAPI = async (code) => {
    const response = await api.get(`/certificates/verify/${encodeURIComponent(code)}`);
    return response.data;
};
