import axios from 'axios';

export const SERVER_URL = (import.meta.env.VITE_SERVER_URL || 'http://localhost:5000').replace(/\/+$/, '');
export const API_BASE_URL = (import.meta.env.VITE_API_URL || `${SERVER_URL}/api`).replace(/\/+$/, '');

const api = axios.create({
    baseURL: API_BASE_URL
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => {
        const method = response.config?.method?.toLowerCase();
        if (['post', 'put', 'patch', 'delete'].includes(method) && !response.config?.url?.includes('/notifications')) {
            window.dispatchEvent(new CustomEvent('clb:sync'));
        }
        return response;
    },
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.dispatchEvent(new CustomEvent('clb:unauthorized'));
        }
        return Promise.reject(error);
    }
);

export const resolveAssetUrl = (assetPath = '') => {
    if (!assetPath) return '';
    if (assetPath.startsWith('http://') || assetPath.startsWith('https://') || assetPath.startsWith('data:')) {
        return assetPath;
    }
    return `${SERVER_URL}${assetPath.startsWith('/') ? '' : '/'}${assetPath}`;
};

export default api;
