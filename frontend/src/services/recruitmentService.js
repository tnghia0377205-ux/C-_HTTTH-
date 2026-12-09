import api from './api.js';

export const applyRecruitmentAPI = async (payload) => {
    const response = await api.post('/recruitments/apply', payload);
    return response.data;
};

export const getRecruitmentsAPI = async (params = {}) => {
    const response = await api.get('/recruitments', { params });
    return response.data;
};

export const updateRecruitmentStatusAPI = async (id, payload) => {
    const response = await api.patch(`/recruitments/${id}/status`, payload);
    return response.data;
};
