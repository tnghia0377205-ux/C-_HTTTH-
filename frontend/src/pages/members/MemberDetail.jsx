import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    Mail,
    Calendar,
    User,
    Download,
    QrCode,
    ShieldCheck,
    LoaderCircle,
    RefreshCw,
    Building2,
    Award,
    CalendarDays
} from 'lucide-react';

import {
    getMemberByIdAPI,
    getMemberQRAPI
} from '../../services/memberService.js';
import { useAuth } from '../../contexts/AuthContext.jsx';

export default function MemberDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { isAdmin } = useAuth();

    const [detail, setDetail] = useState(null);
    const [qrData, setQrData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [qrLoading, setQrLoading] = useState(true);
    const [error, setError] = useState('');
    const [qrError, setQrError] = useState('');

    useEffect(() => {
        const loadMember = async () => {
            try {
                const data = await getMemberByIdAPI(id);
                if (!data?.member) {
                    setError('Không tìm thấy thành viên.');
                } else {
                    setDetail(data);
                }
            } catch (err) {
                setError(err.response?.data?.message || 'Không thể tải thông tin thành viên.');
            } finally {
                setLoading(false);
            }
        };
        loadMember();
    }, [id]);

    const loadQR = async () => {
        setQrLoading(true);
        setQrError('');
        try {
            const data = await getMemberQRAPI(id);
            setQrData(data);
        } catch (err) {
            setQrError(err.response?.data?.message || 'Không thể tạo mã QR. Vui lòng thử lại.');
        } finally {
            setQrLoading(false);
        }
    };

    useEffect(() => {
        loadQR();
    }, [id]);

    const statusLabel = (status) => {
        if (status === 'active') return 'Đang hoạt động';
        if (status === 'pending') return 'Chờ duyệt';
        if (status === 'locked') return 'Đã khóa';
        return status;
    };

    const downloadQR = () => {
        if (!qrData?.qrImage) return;
        const link = document.createElement('a');
        link.href = qrData.qrImage;
        link.download = `QR-${detail?.member?.fullName || 'thanh-vien'}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    if (loading) return <div className="member-page">Đang tải thông tin thành viên...</div>;

    const member = detail?.member;
    if (error || !member) {
        return (
            <div className="member-page">
                <p className="member-error">{error || 'Không tìm thấy thành viên.'}</p>
                <button className="member-back-button" onClick={() => navigate('/members')}>
                    <ArrowLeft size={18} /> Quay lại danh sách
                </button>
            </div>
        );
    }

    const participation = detail.participation || {};
    const certificate = detail.certificate;
    const registrations = detail.registrations || [];
    const attendances = detail.attendances || [];

    return (
        <div className="member-page" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <button className="member-back-button" onClick={() => navigate('/members')}>
                <ArrowLeft size={18} /> Quay lại danh sách
            </button>

            <div className="member-detail-card">
                <div className="member-avatar">{member.fullName?.charAt(0)?.toUpperCase()}</div>
                <h1>{member.fullName}</h1>
                <p>Hồ sơ thành viên · {member.clubPosition || 'Thành viên chính thức'}</p>

                <div className="member-detail-row"><User size={19} /><span>Mã SV / Khoa: <strong>{member.studentId || '--'} {member.faculty ? `· ${member.faculty}` : ''}</strong></span></div>
                <div className="member-detail-row"><Mail size={19} /><span>Email / SĐT: <strong>{member.email} {member.phone ? `· ${member.phone}` : ''}</strong></span></div>
                <div className="member-detail-row">
                    <Building2 size={19} />
                    <span>
                        Ban / Nhóm:{' '}
                        {member.department ? (
                            <button
                                type="button"
                                onClick={() => navigate('/departments')}
                                style={{ background: 'none', border: 'none', padding: 0, color: '#087bd4', fontWeight: 700, cursor: 'pointer' }}
                            >
                                {member.department.name} ({member.department.code})
                            </button>
                        ) : (
                            <strong>Chưa phân Ban</strong>
                        )}
                    </span>
                </div>
                <div className="member-detail-row"><Award size={19} /><span>Điểm CTXH tích lũy: <strong style={{ color: '#087f8c' }}>{member.points ?? participation.totalPoints ?? 0} điểm</strong> · Tỷ lệ tham gia: <strong>{participation.attendedActivities || 0}/{participation.totalActivities || 0} ({participation.participationRate || 0}%)</strong></span></div>
                <div className="member-detail-row"><Calendar size={19} /><span>Ngày tham gia: <strong>{new Date(member.approvedAt || member.createdAt).toLocaleDateString('vi-VN')}</strong></span></div>
                <div className="member-detail-row">
                    <ShieldCheck size={19} />
                    <span>
                        Trạng thái: <strong>{statusLabel(member.status)}</strong> · Chứng nhận:{' '}
                        <strong>{certificate ? `Đã cấp (${certificate.certificateCode})` : participation.eligible ? 'Đủ điều kiện cấp' : 'Chưa đủ điều kiện'}</strong>
                    </span>
                </div>

                <div className="member-qr-section">
                    <div className="member-qr-heading">
                        <div className="member-qr-title-icon"><QrCode size={21} /></div>
                        <div>
                            <h2>Mã QR cá nhân</h2>
                            <p>Mã định danh dùng để điểm danh tại các sự kiện</p>
                        </div>
                    </div>

                    {qrLoading ? (
                        <div className="member-qr-loading"><LoaderCircle className="member-qr-spinner" size={28} /><span>Đang tạo mã QR...</span></div>
                    ) : qrError ? (
                        <div className="member-error">
                            {qrError}
                            <button className="member-qr-retry" onClick={loadQR}><RefreshCw size={15} /> Thử lại</button>
                        </div>
                    ) : qrData?.qrImage ? (
                        <div className="member-qr-content">
                            <div className="member-qr-image-wrap"><img src={qrData.qrImage} alt={`Mã QR của ${member.fullName}`} /></div>
                            <div className="member-qr-code"><span>Mã định danh</span><strong>{qrData.qrCode}</strong></div>
                            <button className="member-qr-download" onClick={downloadQR}><Download size={17} /> Tải mã QR xuống</button>
                        </div>
                    ) : null}
                </div>

                {isAdmin && (
                    <button className="member-add-button" onClick={() => navigate(`/members/edit/${member._id}`)}>
                        Cập nhật thông tin &amp; Ban
                    </button>
                )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
                <section className="panel">
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                        <CalendarDays size={18} color="#087bd4" /> Lịch sử điểm danh ({attendances.length})
                    </h3>
                    {attendances.length === 0 ? (
                        <p style={{ color: '#64748b', fontSize: 13.5 }}>Chưa ghi nhận lượt điểm danh nào.</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {attendances.map((a) => (
                                <div
                                    key={a._id}
                                    onClick={() => a.activity?._id && navigate(`/activities/${a.activity._id}`)}
                                    style={{ padding: 10, borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0', cursor: 'pointer', fontSize: 13 }}
                                >
                                    <strong>{a.activity?.title || 'Hoạt động đã xóa'}</strong>
                                    <div style={{ color: '#64748b', marginTop: 2 }}>
                                        {new Date(a.checkedAt).toLocaleString('vi-VN')} · +{a.activity?.points ?? 5} điểm ({a.method === 'manual' ? 'Thủ công' : a.method === 'event_qr' ? 'Tự check-in QR' : 'Quét QR'})
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="panel">
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                        <CalendarDays size={18} color="#087f8c" /> Sự kiện đã đăng ký ({registrations.length})
                    </h3>
                    {registrations.length === 0 ? (
                        <p style={{ color: '#64748b', fontSize: 13.5 }}>Chưa đăng ký sự kiện nào.</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {registrations.map((r) => (
                                <div
                                    key={r._id}
                                    onClick={() => r.activity?._id && navigate(`/activities/${r.activity._id}`)}
                                    style={{ padding: 10, borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0', cursor: 'pointer', fontSize: 13 }}
                                >
                                    <strong>{r.activity?.title || 'Hoạt động đã xóa'}</strong>
                                    <div style={{ color: '#64748b', marginTop: 2 }}>
                                        Đăng ký: {new Date(r.registeredAt).toLocaleString('vi-VN')}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}
