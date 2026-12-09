import api from './api.js';

export const getPublicActivitiesAPI = async () => {
    const response = await api.get('/activities/public');
    return response.data;
};

export const getActivitiesAPI = async (params = {}) => {
    const response = await api.get('/activities', { params });
    return response.data;
};

export const getActivityDetailAPI = async (id) => {
    const response = await api.get(`/activities/${id}`);
    return response.data;
};

export const createActivityAPI = async (activityData) => {
    const response = await api.post('/activities', activityData);
    return response.data;
};

export const updateActivityAPI = async (id, activityData) => {
    const response = await api.put(`/activities/${id}`, activityData);
    return response.data;
};

export const deleteActivityAPI = async (id) => {
    const response = await api.delete(`/activities/${id}`);
    return response.data;
};

export const scanAttendanceAPI = async (activityId, qrCode) => {
    const response = await api.post('/attendance/scan', { activityId, qrCode });
    return response.data;
};

export const manualAttendanceAPI = async (activityId, memberId, note = '') => {
    const response = await api.post('/attendance/manual', { activityId, memberId, note });
    return response.data;
};

export const selfCheckInAPI = async (activityId, checkInCode) => {
    const response = await api.post('/attendance/self-checkin', { activityId, checkInCode });
    return response.data;
};

export const getAttendanceAPI = async (activityId) => {
    const response = await api.get(`/attendance/activity/${activityId}`);
    return response.data;
};

export const deleteAttendanceAPI = async (attendanceId) => {
    const response = await api.delete(`/attendance/${attendanceId}`);
    return response.data;
};

export const registerActivityAPI = async (activityId) => {
    const response = await api.post(`/activity-registrations/${activityId}/register`);
    return response.data;
};

export const cancelActivityRegistrationAPI = async (activityId) => {
    const response = await api.delete(`/activity-registrations/${activityId}/register`);
    return response.data;
};

export const getMyActivityRegistrationsAPI = async () => {
    const response = await api.get('/activity-registrations/my');
    return response.data;
};

export const getActivityRegistrationsAPI = async (activityId) => {
    const response = await api.get(`/activity-registrations/activity/${activityId}`);
    return response.data;
};
