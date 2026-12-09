import api from './api.js';

export const getMembersAPI = async (params = {}) => {
    const response = await api.get('/members', { params });
    return response.data;
};

export const getMemberByIdAPI = async (id) => {
    const response = await api.get(`/members/${id}`);
    return response.data;
};

export const getPendingMembersAPI = async () => {
    const response = await api.get('/members/pending');
    return response.data;
};

export const approveMemberAPI = async (id) => {
    const response = await api.patch(`/members/${id}/approve`);
    return response.data;
};

export const rejectMemberAPI = async (id) => {
    const response = await api.delete(`/members/${id}/reject`);
    return response.data;
};

export const createMemberAPI = async (memberData) => {
    const response = await api.post('/members', memberData);
    return response.data;
};

export const updateMemberAPI = async (id, memberData) => {
    const response = await api.put(`/members/${id}`, memberData);
    return response.data;
};

export const deleteMemberAPI = async (id) => {
    const response = await api.delete(`/members/${id}`);
    return response.data;
};

export const lockMemberAPI = async (id) => {
    const response = await api.patch(`/members/${id}/lock`);
    return response.data;
};

export const unlockMemberAPI = async (id) => {
    const response = await api.patch(`/members/${id}/unlock`);
    return response.data;
};

export const getMemberQRAPI = async (id) => {
    const response = await api.get(`/members/${id}/qr`);
    return response.data;
};

export const getMyQRAPI = async () => {
    const response = await api.get('/members/my-qr');
    return response.data;
};
