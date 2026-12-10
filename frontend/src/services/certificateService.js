import api from './api';

// Admin: Lay danh sach va thong ke chứng nhận
export const getCertificateSummaryAPI = async () => {
    const response = await api.get('/certificates');
    return response.data;
};

// Thành viên: Xem trang thai chứng nhận cua minh
export const getMyCertificateAPI = async () => {
    const response = await api.get('/certificates/my');
    return response.data;
};

// Admin: Cap chứng nhận cho thành viên
export const issueCertificateAPI = async (memberId) => {
    const response = await api.post(`/certificates/issue/${memberId}`);
    return response.data;
};

// Admin: Cap hang loat cho tat ca thành viên du dieu kien
export const issueBatchCertificatesAPI = async () => {
    const response = await api.post('/certificates/issue-batch');
    return response.data;
};
