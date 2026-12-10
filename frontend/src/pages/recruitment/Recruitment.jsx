import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, Search, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { getRecruitmentsAPI, updateRecruitmentStatusAPI } from '../../services/recruitmentService.js';

const STATUS_META = {
    pending: { label: 'Chờ xét duyệt', bg: '#fef3c7', color: '#b45309' },
    interviewing: { label: 'Mời phỏng vấn', bg: '#e0f2fe', color: '#0369a1' },
    approved: { label: 'Trúng tuyển', bg: '#d1fae5', color: '#047857' },
    rejected: { label: 'Từ chối', bg: '#fee2e2', color: '#b91c1c' }
};

export default function Recruitment() {
    const navigate = useNavigate();
    const { isAdmin } = useAuth();
    const [applications, setApplications] = useState([]);
    const [status, setStatus] = useState('');
    const [keyword, setKeyword] = useState('');
    const [loading, setLoading] = useState(true);
    const [msg, setMsg] = useState('');
    const [err, setErr] = useState('');

    const loadData = async () => {
        try {
            setLoading(true);
            const res = await getRecruitmentsAPI({ status, keyword });
            setApplications(res.applications || []);
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Không thể tải danh sách hồ sơ tuyển thành viên.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [status]);

    useEffect(() => {
        const onSync = () => loadData();
        window.addEventListener('clb:sync', onSync);
        return () => window.removeEventListener('clb:sync', onSync);
    }, [status, keyword]);

    const handleChangeStatus = async (app, nextStatus) => {
        const label = STATUS_META[nextStatus]?.label || nextStatus;
        if (!window.confirm(`Chuyển hồ sơ của "${app.fullName}" sang trạng thái "${label}"?`)) return;

        setMsg('');
        setErr('');
        try {
            const res = await updateRecruitmentStatusAPI(app._id, {
                status: nextStatus,
                createAccount: nextStatus === 'approved'
            });
            setMsg(res.message || 'Cập nhật hồ sơ thành công.');
            await loadData();
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Không thể cập nhật trạng thái hồ sơ.');
        }
    };

    return (
        <div className="dashboard-content" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <section className="panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div>
                    <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <UserPlus size={22} color="#087f8c" /> Quản lý Tuyển Thành viên &amp; Cộng tác viên
                    </h2>
                    <p style={{ color: '#64748b', marginTop: 4 }}>
                        Tiếp nhận đơn đăng ký từ sinh viên ngoài CLB, hẹn phỏng vấn và tự động cấp tài khoản khi trúng tuyển
                    </p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <input
                        placeholder="Tìm theo tên, email, mã SV..."
                        value={keyword}
                        onChange={(e) => setKeyword(e.target.value)}
                        style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1' }}
                    />
                    <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1' }}
                    >
                        <option value="">Tất cả trạng thái</option>
                        <option value="pending">Chờ xét duyệt</option>
                        <option value="interviewing">Mời phỏng vấn</option>
                        <option value="approved">Trúng tuyển</option>
                        <option value="rejected">Từ chối</option>
                    </select>
                    <button
                        onClick={loadData}
                        style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: '#087bd4', color: '#fff', display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}
                    >
                        <Search size={15} /> Lọc
                    </button>
                </div>
            </section>

            {msg && <div className="pending-alert success">{msg}</div>}
            {err && <div className="pending-alert error">{err}</div>}

            {loading ? (
                <div className="panel">Đang tải hồ sơ ứng tuyển...</div>
            ) : applications.length === 0 ? (
                <div className="panel">Chưa có hồ sơ ứng tuyển nào phù hợp.</div>
            ) : (
                <div className="pending-table-wrap">
                    <table className="pending-table">
                        <thead>
                            <tr>
                                <th>Ứng viên</th>
                                <th>Mã SV / Khoa</th>
                                <th>Ban nguyện vọng</th>
                                <th>Kỹ năng &amp; Lý do tham gia</th>
                                <th>Trạng thái</th>
                                {isAdmin && <th>Xử lý</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {applications.map((app) => {
                                const st = STATUS_META[app.status] || STATUS_META.pending;
                                return (
                                    <tr key={app._id}>
                                        <td>
                                            <strong>{app.fullName}</strong>
                                            <div style={{ fontSize: 12, color: '#64748b' }}>{app.email} · {app.phone}</div>
                                        </td>
                                        <td>
                                            <div>{app.studentId || '--'}</div>
                                            <div style={{ fontSize: 12, color: '#64748b' }}>{app.faculty || '--'}</div>
                                        </td>
                                        <td>
                                            {app.desiredDepartment?.name ? (
                                                <button
                                                    type="button"
                                                    onClick={() => navigate('/departments')}
                                                    style={{ background: 'none', border: 'none', padding: 0, color: '#0f62c9', fontWeight: 600, cursor: 'pointer', textAlign: 'left' }}
                                                >
                                                    {app.desiredDepartment.name}
                                                </button>
                                            ) : (
                                                'Chưa chọn Ban'
                                            )}
                                        </td>
                                        <td style={{ maxWidth: 280, fontSize: 13 }}>
                                            {app.skills && <div><strong>Kỹ năng:</strong> {app.skills}</div>}
                                            <div style={{ color: '#475569' }}>{app.motivation}</div>
                                        </td>
                                        <td>
                                            <span style={{ padding: '4px 10px', borderRadius: 99, fontSize: 12, fontWeight: 700, background: st.bg, color: st.color }}>
                                                {st.label}
                                            </span>
                                            {app.status === 'approved' && (
                                                <div style={{ marginTop: 4 }}>
                                                    <button
                                                        type="button"
                                                        onClick={() => navigate('/members')}
                                                        style={{ background: 'none', border: 'none', padding: 0, fontSize: 12, color: '#0d7a82', fontWeight: 600, cursor: 'pointer' }}
                                                    >
                                                        Xem danh sách thành viên
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                        {isAdmin && (
                                            <td className="actions-cell">
                                                {app.status === 'pending' && (
                                                    <button
                                                        className="btn-refresh"
                                                        onClick={() => handleChangeStatus(app, 'interviewing')}
                                                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                                                    >
                                                        <Clock size={14} /> Mời PV
                                                    </button>
                                                )}
                                                {(app.status === 'pending' || app.status === 'interviewing') && (
                                                    <>
                                                        <button
                                                            className="btn-approve"
                                                            onClick={() => handleChangeStatus(app, 'approved')}
                                                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                                                        >
                                                            <CheckCircle2 size={14} /> Duyệt
                                                        </button>
                                                        <button
                                                            className="btn-reject"
                                                            onClick={() => handleChangeStatus(app, 'rejected')}
                                                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                                                        >
                                                            <XCircle size={14} /> Loại
                                                        </button>
                                                    </>
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
