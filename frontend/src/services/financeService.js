import api from './api.js';

export const getTransactionsAPI = async (params = {}) => {
    const response = await api.get('/finance', { params });
    return response.data;
};

export const createTransactionAPI = async (payload) => {
    const response = await api.post('/finance', payload);
    return response.data;
};

export const updateTransactionAPI = async (id, payload) => {
    const response = await api.put(`/finance/${id}`, payload);
    return response.data;
};

export const deleteTransactionAPI = async (id) => {
    const response = await api.delete(`/finance/${id}`);
    return response.data;
};
