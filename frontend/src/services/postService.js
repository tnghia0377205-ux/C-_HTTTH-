import api from './api.js';

export const getPublicPostsAPI = async () => {
    const response = await api.get('/posts/public');
    return response.data;
};

export const getPostsAPI = async (params = {}) => {
    const response = await api.get('/posts', { params });
    return response.data;
};

export const getPostByIdAPI = async (id) => {
    const response = await api.get(`/posts/${id}`);
    return response.data;
};

export const createPostAPI = async (formData) => {
    const response = await api.post('/posts', formData);
    return response.data;
};

export const updatePostAPI = async (id, formData) => {
    const response = await api.put(`/posts/${id}`, formData);
    return response.data;
};

export const deletePostAPI = async (id) => {
    const response = await api.delete(`/posts/${id}`);
    return response.data;
};

export const toggleLikePostAPI = async (id) => {
    const response = await api.post(`/posts/${id}/like`);
    return response.data;
};

export const addCommentPostAPI = async (id, content) => {
    const response = await api.post(`/posts/${id}/comments`, { content });
    return response.data;
};

export const deleteCommentPostAPI = async (id, commentId) => {
    const response = await api.delete(`/posts/${id}/comments/${commentId}`);
    return response.data;
};
