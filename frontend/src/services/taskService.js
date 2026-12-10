import api from './api.js';

export const getTasksByActivityAPI = async (activityId) => {
    const response = await api.get(`/tasks/activity/${activityId}`);
    return response.data;
};

export const getMyTasksAPI = async () => {
    const response = await api.get('/tasks/my');
    return response.data;
};

export const createTaskAPI = async (payload) => {
    const response = await api.post('/tasks', payload);
    return response.data;
};

export const updateTaskAPI = async (id, payload) => {
    const response = await api.patch(`/tasks/${id}`, payload);
    return response.data;
};

export const deleteTaskAPI = async (id) => {
    const response = await api.delete(`/tasks/${id}`);
    return response.data;
};
