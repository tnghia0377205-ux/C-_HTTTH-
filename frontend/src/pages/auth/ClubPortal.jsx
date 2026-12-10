import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    HeartHandshake,
    CalendarDays,
    Users,
    Newspaper,
    UserPlus,
    ShieldCheck,
    MapPin,
    Send
} from 'lucide-react';
import { getPublicDepartmentsAPI } from '../../services/departmentService.js';
import { getPublicActivitiesAPI } from '../../services/clubActivityService.js';
import { getPublicPostsAPI } from '../../services/postService.js';
import { applyRecruitmentAPI } from '../../services/recruitmentService.js';
import { verifyCertificateAPI } from '../../services/dashboardService.js';
import { resolveAssetUrl } from '../../services/api.js';

export default function ClubPortal() {
    const [departments, setDepartments] = useState([]);
    const [activities, setActivities] = useState([]);
    const [posts, setPosts] = useState([]);

    const [form, setForm] = useState({
        fullName: '',
        email: '',
        phone: '',
        studentId: '',
        faculty: '',
        desiredDepartment: '',
        skills: '',
        motivation: ''
    });
    const [applyMsg, setApplyMsg] = useState('');
    const [applyErr, setApplyErr] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const [certCode, setCertCode] = useState('');
    const [certResult, setCertResult] = useState(null);
    const [certErr, setCertErr] = useState('');

    const loadPortalData = () => {
        Promise.allSettled([
            getPublicDepartmentsAPI(),
            getPublicActivitiesAPI(),
            getPublicPostsAPI()
        ]).then(([d, a, p]) => {
            if (d.status === 'fulfilled') setDepartments(d.value.departments || []);
            if (a.status === 'fulfilled') setActivities(a.value.activities || []);
            if (p.status === 'fulfilled') setPosts(p.value.data || []);
        });
    };

    useEffect(() => {
        loadPortalData();
    }, []);

    const handleApply = async (e) => {
        e.preventDefault();
        setApplyMsg('');
        setApplyErr('');
        try {
            setSubmitting(true);
            const res = await applyRecruitmentAPI({
                ...form,
                desiredDepartment: form.desiredDepartment || null
            });
            setApplyMsg(res.message || 'Nộp đơn ứng tuyển thành công. Ban Chủ nhiệm sẽ sớm liên hệ với bạn.');
            setForm({ fullName: '', email: '', phone: '', studentId: '', faculty: '', desiredDepartment: '', skills: '', motivation: '' });
        } catch (ex) {
            setApplyErr(ex.response?.data?.message || 'Không thể gửi đơn ứng tuyển.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleVerifyCert = async (e) => {
        e.preventDefault();
        setCertErr('');
        setCertResult(null);
        try {
            const res = await verifyCertificateAPI(certCode.trim());
            setCertResult(res.certificate);
        } catch (ex) {
            setCertErr(ex.response?.data?.message || 'Không tìm thấy chứng nhận hợp lệ.');
        }
    };

    const inputStyle = {
        padding: '10px 12px',
        borderRadius: 10,
        border: '1px solid rgba(15, 23, 42, 0.14)',
        background: '#f8fafc',
        color: '#0f172a',
        fontSize: 14
    };

    return (
        <div style={{ minHeight: '100vh', background: '#f6f8fb', color: '#0f172a' }}>
            <header style={{
                background: 'linear-gradient(120deg, #0b1628 0%, #0f4c92 60%, #0d7a82 100%)',
                color: '#fff',
                padding: '18px 28px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 14,
                borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                        width: 42,
                        height: 42,
                        borderRadius: 12,
                        background: 'rgba(255, 255, 255, 0.12)',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}>
                        <HeartHandshake size={22} strokeWidth={1.85} />
                    </div>
                    <div>
                        <strong style={{ fontSize: 17, display: 'block' }}>CLB Dấu Chân Tình Nguyện</strong>
                        <div style={{ fontSize: 12.5, color: '#cbd5e1' }}>
                            Cổng thông tin Cộng đồng và Tuyển Cộng tác viên
                        </div>
                    </div>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <Link
                        to="/login"
                        style={{
                            padding: '8px 16px',
                            borderRadius: 10,
                            background: '#fff',
                            color: '#0b1628',
                            textDecoration: 'none',
                            fontWeight: 700,
                            fontSize: 13.5
                        }}
                    >
                        Đăng nhập thành viên
                    </Link>
                    <Link
                        to="/register"
                        style={{
                            padding: '8px 16px',
                            borderRadius: 10,
                            border: '1px solid rgba(255,255,255,0.35)',
                            color: '#fff',
                            textDecoration: 'none',
                            fontWeight: 600,
                            fontSize: 13.5
                        }}
                    >
                        Đăng ký tài khoản
                    </Link>
                </div>
            </header>

            <main style={{ maxWidth: 1180, margin: '0 auto', padding: '28px 20px', display: 'flex', flexDirection: 'column', gap: 24 }}>
                <section className="panel">
                    <h2 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, fontSize: 18 }}>
                        <Users size={20} strokeWidth={1.75} color="#0f62c9" /> Cơ cấu các Ban chuyên môn ({departments.length})
                    </h2>
                    {departments.length === 0 ? (
                        <p style={{ color: '#64748b' }}>CLB gồm các Ban Truyền thông, Ban Sự kiện, Ban Hậu cần và Ban Chuyên môn Tình nguyện.</p>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 14 }}>
                            {departments.map((d) => (
                                <div
                                    key={d._id}
                                    style={{
                                        padding: 16,
                                        borderRadius: 12,
                                        border: '1px solid rgba(15, 23, 42, 0.08)',
                                        borderTop: `3px solid ${d.color || '#0f62c9'}`,
                                        background: '#f8fafc'
                                    }}
                                >
                                    <strong style={{ color: '#0f172a' }}>{d.name}</strong>
                                    <div style={{ fontSize: 13, color: '#64748b', marginTop: 4, lineHeight: 1.5 }}>
                                        {d.description || 'Ban chuyên môn CLB'}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="panel">
                    <h2 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, fontSize: 18 }}>
                        <CalendarDays size={20} strokeWidth={1.75} color="#0d7a82" /> Sự kiện và Hoạt động nổi bật
                    </h2>
                    {activities.length === 0 ? (
                        <p style={{ color: '#64748b' }}>Hiện chưa có sự kiện công khai nào.</p>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: 14 }}>
                            {activities.slice(0, 6).map((a) => (
                                <div
                                    key={a._id}
                                    style={{
                                        padding: 16,
                                        borderRadius: 12,
                                        border: '1px solid rgba(15, 23, 42, 0.08)',
                                        background: '#fff'
                                    }}
                                >
                                    <span style={{
                                        fontSize: 11.5,
                                        fontWeight: 600,
                                        padding: '3px 10px',
                                        borderRadius: 99,
                                        background: '#eff6ff',
                                        color: '#0f62c9'
                                    }}>
                                        {a.category || 'Tình nguyện'}
                                    </span>
                                    <h4 style={{ marginTop: 10, marginBottom: 6, fontSize: 15.5, color: '#0f172a' }}>{a.title}</h4>
                                    <div style={{ fontSize: 12.5, color: '#64748b' }}>
                                        {new Date(a.startTime).toLocaleString('vi-VN')}
                                    </div>
                                    <div style={{ fontSize: 12.5, color: '#475569', display: 'flex', alignItems: 'center', gap: 5, marginTop: 6 }}>
                                        <MapPin size={14} /> {a.location || 'Thông báo sau'}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="panel">
                    <h2 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, fontSize: 18 }}>
                        <Newspaper size={20} strokeWidth={1.75} color="#0f62c9" /> Bản tin Cộng đồng CLB
                    </h2>
                    {posts.length === 0 ? (
                        <p style={{ color: '#64748b' }}>Chưa có bài viết mới.</p>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 14 }}>
                            {posts.slice(0, 4).map((p) => (
                                <article
                                    key={p._id}
                                    style={{
                                        padding: 16,
                                        borderRadius: 12,
                                        border: '1px solid rgba(15, 23, 42, 0.08)',
                                        background: '#fff'
                                    }}
                                >
                                    {p.images?.[0] && (
                                        <img
                                            src={resolveAssetUrl(p.images[0])}
                                            alt={p.title}
                                            style={{ width: '100%', height: 160, objectFit: 'cover', borderRadius: 10, marginBottom: 10 }}
                                        />
                                    )}
                                    <h4 style={{ color: '#0f172a', fontSize: 15.5 }}>{p.title}</h4>
                                    <p style={{ fontSize: 13, color: '#475569', marginTop: 6, lineHeight: 1.55 }}>
                                        {p.content?.slice(0, 140)}{p.content?.length > 140 ? '...' : ''}
                                    </p>
                                </article>
                            ))}
                        </div>
                    )}
                </section>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
                    <form className="panel" onSubmit={handleApply} style={{ display: 'grid', gap: 10 }}>
                        <h2 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 18 }}>
                            <UserPlus size={20} strokeWidth={1.75} color="#0d7a82" /> Nộp đơn Tuyển Thành viên và CTV
                        </h2>
                        {applyMsg && <div className="pending-alert success">{applyMsg}</div>}
                        {applyErr && <div className="pending-alert error">{applyErr}</div>}

                        <input placeholder="Họ và tên" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required style={inputStyle} />
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                            <input type="email" placeholder="Email liên hệ" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required style={inputStyle} />
                            <input placeholder="Số điện thoại" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required style={inputStyle} />
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                            <input placeholder="Mã sinh viên" value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} style={inputStyle} />
                            <input placeholder="Khoa / Lớp" value={form.faculty} onChange={(e) => setForm({ ...form, faculty: e.target.value })} style={inputStyle} />
                        </div>
                        <select value={form.desiredDepartment} onChange={(e) => setForm({ ...form, desiredDepartment: e.target.value })} style={inputStyle}>
                            <option value="">Chọn Ban nguyện vọng</option>
                            {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                        </select>
                        <input placeholder="Kỹ năng, thế mạnh (MC, Thiết kế, Truyền thông)" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} style={inputStyle} />
                        <textarea rows={3} placeholder="Lý do muốn gia nhập CLB Dấu Chân Tình Nguyện" value={form.motivation} onChange={(e) => setForm({ ...form, motivation: e.target.value })} required style={inputStyle} />
                        <button
                            type="submit"
                            disabled={submitting}
                            style={{
                                padding: '11px 16px',
                                borderRadius: 10,
                                border: 'none',
                                background: '#0d7a82',
                                color: '#fff',
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 6,
                                cursor: 'pointer'
                            }}
                        >
                            <Send size={16} /> {submitting ? 'Đang gửi...' : 'Gửi đơn ứng tuyển'}
                        </button>
                    </form>

                    <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <h2 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 18 }}>
                            <ShieldCheck size={20} strokeWidth={1.75} color="#0f62c9" /> Tra cứu Xác thực Chứng nhận
                        </h2>
                        <p style={{ fontSize: 13.5, color: '#64748b', lineHeight: 1.55 }}>
                            Nhập mã chứng nhận (ví dụ CLB-...) để kiểm tra tính hợp lệ của Giấy chứng nhận tham gia hoạt động tình nguyện.
                        </p>
                        <form onSubmit={handleVerifyCert} style={{ display: 'flex', gap: 8 }}>
                            <input
                                placeholder="Nhập mã chứng nhận"
                                value={certCode}
                                onChange={(e) => setCertCode(e.target.value)}
                                required
                                style={{ ...inputStyle, flex: 1 }}
                            />
                            <button
                                type="submit"
                                style={{
                                    padding: '10px 18px',
                                    borderRadius: 10,
                                    border: 'none',
                                    background: '#0f62c9',
                                    color: '#fff',
                                    fontWeight: 700,
                                    cursor: 'pointer'
                                }}
                            >
                                Kiểm tra
                            </button>
                        </form>
                        {certErr && <div className="pending-alert error">{certErr}</div>}
                        {certResult && (
                            <div style={{ padding: 14, borderRadius: 10, background: '#ecfdf5', border: '1px solid #a7f3d0', fontSize: 13.5 }}>
                                <strong style={{ color: '#065f46' }}>Chứng nhận hợp lệ</strong>
                                <div style={{ marginTop: 6 }}>Thành viên: <strong>{certResult.member?.fullName}</strong> ({certResult.member?.studentId || '--'})</div>
                                <div>Tỷ lệ tham gia: <strong>{certResult.attendedActivities}/{certResult.totalActivities} buổi ({certResult.participationRate}%)</strong></div>
                                <div>Ngày cấp: {new Date(certResult.issuedAt).toLocaleDateString('vi-VN')}</div>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
