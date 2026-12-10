import React, { useEffect, useState } from 'react';
import {
    getPendingMembersAPI,
    approveMemberAPI,
    rejectMemberAPI
} from '../../services/memberService.js';
import './PendingMembers.css';

export default function PendingMembers() {
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [processingId, setProcessingId] = useState('');

    const loadMembers = async () => {
        setLoading(true);
        setError('');
        try {
            const data = await getPendingMembersAPI();
            setMembers(data.members || []);
        } catch (err) {
            setError(err.response?.data?.message || 'Không thể tải danh sách chờ duyệt.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadMembers();
        const onSync = () => loadMembers();
        window.addEventListener('clb:sync', onSync);
        return () => window.removeEventListener('clb:sync', onSync);
    }, []);

    const handleApprove = async (id) => {
        if (!window.confirm('Bạn có chắc chắn muốn duyệt tài khoản này?')) return;
        setProcessingId(id);
        setMessage('');
        setError('');
        try {
            const res = await approveMemberAPI(id);
            setMessage(res.message || 'Duyệt thành viên thành công.');
            setMembers((prev) => prev.filter((item) => item._id !== id));
        } catch (err) {
            setError(err.response?.data?.message || 'Duyệt thành viên thất bại.');
        } finally {
            setProcessingId('');
        }
    };

    const handleReject = async (id) => {
        if (!window.confirm('Từ chối và xóa yêu cầu đăng ký này?')) return;
        setProcessingId(id);
        setMessage('');
        setError('');
        try {
            await rejectMemberAPI(id);
            setMessage('Đã từ chối yêu cầu đăng ký.');
            setMembers((prev) => prev.filter((item) => item._id !== id));
        } catch (err) {
            setError(err.response?.data?.message || 'Từ chối thất bại.');
        } finally {
            setProcessingId('');
        }
    };

    return (
        <div className="dashboard-content" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <section className="panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ fontSize: 14, color: '#475569' }}>
                    Đang chờ xét duyệt: <strong style={{ color: '#0f172a' }}>{members.length}</strong> tài khoản
                </div>
                <button type="button" className="btn-refresh" onClick={loadMembers} disabled={loading}>
                    Làm mới
                </button>
            </section>

            {message && <div className="pending-alert success">{message}</div>}
            {error && <div className="pending-alert error">{error}</div>}

            {loading ? (
                <div className="pending-empty">Đang tải danh sách...</div>
            ) : members.length === 0 ? (
                <div className="pending-empty">Hiện không có tài khoản nào đang chờ duyệt.</div>
            ) : (
                <div className="pending-table-wrap">
                    <table className="pending-table">
                        <thead>
                            <tr>
                                <th>Họ và tên</th>
                                <th>Email</th>
                                <th>Mã SV / Khoa</th>
                                <th>Ngày đăng ký</th>
                                <th>Thao tác</th>
                            </tr>
                        </thead>
                        <tbody>
                            {members.map((member) => (
                                <tr key={member._id}>
                                    <td><strong>{member.fullName}</strong></td>
                                    <td>{member.email}</td>
                                    <td>{member.studentId || '--'}{member.faculty ? ` · ${member.faculty}` : ''}</td>
                                    <td>{new Date(member.createdAt).toLocaleString('vi-VN')}</td>
                                    <td className="actions-cell">
                                        <button
                                            className="btn-approve"
                                            disabled={processingId === member._id}
                                            onClick={() => handleApprove(member._id)}
                                        >
                                            Duyệt
                                        </button>
                                        <button
                                            className="btn-reject"
                                            disabled={processingId === member._id}
                                            onClick={() => handleReject(member._id)}
                                        >
                                            Từ chối
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
