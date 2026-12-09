import api from './api.js';

export const getPublicDepartmentsAPI = async () => {
    const response = await api.get('/departments/public');
    return response.data;
};

export const getDepartmentsAPI = async () => {
    const response = await api.get('/departments');
    return response.data;
};

export const getDepartmentByIdAPI = async (id) => {
    const response = await api.get(`/departments/${id}`);
    return response.data;
};

export const createDepartmentAPI = async (payload) => {
    const response = await api.post('/departments', payload);
    return response.data;
};

export const updateDepartmentAPI = async (id, payload) => {
    const response = await api.put(`/departments/${id}`, payload);
    return response.data;
};

export const deleteDepartmentAPI = async (id) => {
    const response = await api.delete(`/departments/${id}`);
    return response.data;
};

export const assignDepartmentMemberAPI = async (deptId, payload) => {
    const response = await api.patch(`/departments/${deptId}/assign-member`, payload);
    return response.data;
};
