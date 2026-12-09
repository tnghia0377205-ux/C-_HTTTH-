import api from './api.js';

export const loginAPI = async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
};

export const registerAPI = async (fullName, email, password, extra = {}) => {
    const response = await api.post('/auth/register', { fullName, email, password, ...extra });
    return response.data;
};

export const getMeAPI = async () => {
    const response = await api.get('/auth/me');
    return response.data;
};

export const updateProfileAPI = async (payload) => {
    const response = await api.put('/auth/me', payload);
    return response.data;
};

export const changePasswordAPI = async (payload) => {
    const response = await api.put('/auth/change-password', payload);
    return response.data;
};

export const forgotPasswordAPI = async (email) => {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
};

export const resetPasswordAPI = async (payload) => {
    const response = await api.post('/auth/reset-password', payload);
    return response.data;
};
