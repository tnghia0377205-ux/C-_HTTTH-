import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, MapPin, Users, Award, QrCode, CheckCircle2, UserCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import {
    getActivityDetailAPI,
    getActivityRegistrationsAPI,
    registerActivityAPI,
    cancelActivityRegistrationAPI,
    manualAttendanceAPI,
    selfCheckInAPI
} from '../../services/clubActivityService.js';

export default function ActivityDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { isOrganizer } = useAuth();

    const [activity, setActivity] = useState(null);
    const [registrations, setRegistrations] = useState([]);
    const [checkCodeInput, setCheckCodeInput] = useState('');
    const [loading, setLoading] = useState(true);
    const [msg, setMsg] = useState('');
    const [err, setErr] = useState('');

    const loadDetail = async () => {
        try {
            setLoading(true);
            const res = await getActivityDetailAPI(id);
            setActivity(res.activity);

            if (isOrganizer) {
                const regRes = await getActivityRegistrationsAPI(id);
                setRegistrations(regRes.registrations || []);
            }
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Không thể tải chi tiết sự kiện.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDetail();
        const onSync = () => loadDetail();
        window.addEventListener('clb:sync', onSync);
        return () => window.removeEventListener('clb:sync', onSync);
    }, [id, isOrganizer]);

    const handleRegisterToggle = async () => {
        setMsg('');
        setErr('');
        try {
            if (activity.isRegistered) {
                const res = await cancelActivityRegistrationAPI(id);
                setMsg(res.message);
            } else {
                const res = await registerActivityAPI(id);
                setMsg(res.message);
            }
            await loadDetail();
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Thao tác đăng ký thất bại.');
        }
    };

    const handleSelfCheckIn = async (e) => {
        e.preventDefault();
        setMsg('');
        setErr('');
        try {
            const res = await selfCheckInAPI(id, checkCodeInput);
            setMsg(res.message);
            setCheckCodeInput('');
            await loadDetail();
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Check-in thất bại.');
        }
    };

    const handleManualAttendance = async (memberId) => {
        setMsg('');
        setErr('');
        try {
            const res = await manualAttendanceAPI(id, memberId, 'Điểm danh thủ công từ chi tiết sự kiện');
            setMsg(res.message);
            await loadDetail();
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Điểm danh thất bại.');
        }
    };

    if (loading) return <div className="dashboard-content"><div className="panel">Đang tải chi tiết sự kiện...</div></div>;
    if (!activity) return <div className="dashboard-content"><div className="panel">{err || 'Không tìm thấy sự kiện.'}</div></div>;

    return (
        <div className="dashboard-content" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <button
                    onClick={() => navigate('/activities')}
                    style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid rgba(15, 23, 42, 0.12)', background: '#fff', display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontWeight: 600 }}
                >
                    <ArrowLeft size={16} /> Quay lại danh sách
                </button>
                {isOrganizer && (
                    <button
                        type="button"
                        onClick={() => navigate(`/attendance?activityId=${id}`)}
                        style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: '#0f62c9', color: '#fff', display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontWeight: 600 }}
                    >
                        <QrCode size={16} /> Quét QR điểm danh
                    </button>
                )}
            </div>

            {msg && <div className="pending-alert success">{msg}</div>}
            {err && <div className="pending-alert error">{err}</div>}

            <section className="panel" style={{ display: 'grid', gridTemplateColumns: isOrganizer ? '2fr 1fr' : '1fr', gap: 20 }}>
                <div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                        <span style={{ padding: '3px 10px', borderRadius: 99, fontSize: 12, fontWeight: 700, background: '#eaf6ff', color: '#087bd4' }}>
                            {activity.category || 'Tình nguyện'}
                        </span>
                        <span style={{ padding: '3px 10px', borderRadius: 99, fontSize: 12, fontWeight: 700, background: '#ecfdf5', color: '#059669' }}>
                            +{activity.points || 5} điểm CTXH
                        </span>
                        {activity.organizerDepartment && (
                            <button
                                type="button"
                                onClick={() => navigate('/departments')}
                                style={{ padding: '3px 10px', borderRadius: 99, fontSize: 12, fontWeight: 700, background: '#f1f5f9', color: '#334155', border: '1px solid rgba(15, 23, 42, 0.08)', cursor: 'pointer' }}
                            >
                                Phụ trách: {activity.organizerDepartment.name}
                            </button>
                        )}
                    </div>
                    <h1 style={{ fontSize: 22, marginBottom: 10 }}>{activity.title}</h1>
                    <p style={{ color: '#475569', lineHeight: 1.6, marginBottom: 14 }}>
                        {activity.description || 'Chưa có mô tả chi tiết cho hoạt động này.'}
                    </p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, fontSize: 14, color: '#334155' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <CalendarDays size={16} color="#087bd4" />
                            <span>{new Date(activity.startTime).toLocaleString('vi-VN')} - {new Date(activity.endTime).toLocaleString('vi-VN')}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <MapPin size={16} color="#087bd4" />
                            <span>{activity.location || 'Chưa cập nhật địa điểm'}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Users size={16} color="#087f8c" />
                            <span>Đã đăng ký: <strong>{activity.registeredCount || 0}</strong> {activity.maxParticipants > 0 ? `/ ${activity.maxParticipants}` : '(Không giới hạn)'}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Award size={16} color="#059669" />
                            <span>Đã điểm danh: <strong>{activity.attendedCount || 0}</strong> lượt</span>
                        </div>
                    </div>

                    {!isOrganizer && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 18 }}>
                            {activity.status === 'upcoming' && (
                                <button
                                    onClick={handleRegisterToggle}
                                    style={{
                                        padding: '10px 18px',
                                        borderRadius: 10,
                                        border: 'none',
                                        background: activity.isRegistered ? '#ef4444' : '#087bd4',
                                        color: '#fff',
                                        fontWeight: 700,
                                        cursor: 'pointer'
                                    }}
                                >
                                    {activity.isRegistered ? 'Hủy đăng ký tham gia' : 'Đăng ký tham gia ngay'}
                                </button>
                            )}
                            {activity.status === 'ongoing' && (
                                <form onSubmit={handleSelfCheckIn} style={{ display: 'flex', gap: 8 }}>
                                    <input
                                        placeholder="Nhập mã Check-in sự kiện..."
                                        value={checkCodeInput}
                                        onChange={(e) => setCheckCodeInput(e.target.value)}
                                        required
                                        style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1' }}
                                    />
                                    <button type="submit" style={{ padding: '9px 16px', borderRadius: 8, border: 'none', background: '#059669', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                                        Tự Check-in
                                    </button>
                                </form>
                            )}
                        </div>
                    )}
                </div>

                {isOrganizer && activity.checkInQrImage && (
                    <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, textAlign: 'center' }}>
                        <h4 style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 8 }}>
                            <QrCode size={16} color="#087bd4" /> Mã QR Check-in Sự kiện
                        </h4>
                        <img src={activity.checkInQrImage} alt="QR Check-in Sự kiện" style={{ width: 170, height: 170, margin: '0 auto', borderRadius: 8 }} />
                        <div style={{ fontSize: 11, color: '#64748b', marginTop: 8, wordBreak: 'break-all' }}>
                            Mã: <strong>{activity.checkInCode}</strong>
                        </div>
                    </div>
                )}
            </section>

            {isOrganizer && (
                <section className="panel">
                    <h3 style={{ marginBottom: 12 }}>Danh sách đăng ký &amp; Đối chiếu điểm danh ({registrations.length})</h3>
                    {registrations.length === 0 ? (
                        <p style={{ color: '#64748b' }}>Chưa có thành viên nào đăng ký tham gia sự kiện này.</p>
                    ) : (
                        <div className="pending-table-wrap">
                            <table className="pending-table">
                                <thead>
                                    <tr>
                                        <th>Thành viên</th>
                                        <th>Ban / Nhóm</th>
                                        <th>Thời gian ĐK</th>
                                        <th>Trạng thái điểm danh</th>
                                        <th>Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {registrations.map((r) => (
                                        <tr key={r._id}>
                                            <td>
                                                {r.member?._id ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => navigate(`/members/${r.member._id}`)}
                                                        style={{ background: 'none', border: 'none', padding: 0, color: '#0f62c9', fontWeight: 700, cursor: 'pointer', textAlign: 'left' }}
                                                    >
                                                        {r.member?.fullName}
                                                    </button>
                                                ) : (
                                                    <strong>{r.member?.fullName}</strong>
                                                )}
                                                <div style={{ fontSize: 12, color: '#64748b' }}>{r.member?.email} · {r.member?.studentId || '--'}</div>
                                            </td>
                                            <td>{r.member?.department?.name || 'Chưa phân Ban'}</td>
                                            <td>{new Date(r.registeredAt).toLocaleString('vi-VN')}</td>
                                            <td>
                                                {r.attended ? (
                                                    <span style={{ color: '#059669', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                                        <CheckCircle2 size={15} /> Đã điểm danh ({r.checkMethod === 'manual' ? 'Thủ công' : r.checkMethod === 'event_qr' ? 'Tự check-in QR' : 'Quét QR'})
                                                    </span>
                                                ) : (
                                                    <span style={{ color: '#d97706' }}>Chưa điểm danh</span>
                                                )}
                                            </td>
                                            <td>
                                                {!r.attended && (
                                                    <button
                                                        className="btn-approve"
                                                        onClick={() => handleManualAttendance(r.member._id)}
                                                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                                                    >
                                                        <UserCheck size={14} /> Điểm danh bù
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            )}
        </div>
    );
}
