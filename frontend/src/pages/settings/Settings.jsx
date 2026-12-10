import React, { useEffect, useState } from 'react';
import { User, KeyRound, ShieldCheck, Save, RefreshCw } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { changePasswordAPI } from '../../services/authService.js';
import { getAuditLogsAPI } from '../../services/dashboardService.js';

export default function Settings() {
    const { user, updateProfile, isAdmin } = useAuth();

    const [profile, setProfile] = useState({
        fullName: user?.fullName || '',
        studentId: user?.studentId || '',
        phone: user?.phone || '',
        faculty: user?.faculty || ''
    });
    const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirm: '' });
    const [logs, setLogs] = useState([]);
    const [msg, setMsg] = useState('');
    const [err, setErr] = useState('');

    useEffect(() => {
        if (user) {
            setProfile({
                fullName: user.fullName || '',
                studentId: user.studentId || '',
                phone: user.phone || '',
                faculty: user.faculty || ''
            });
        }
    }, [user]);

    const loadAudit = async () => {
        if (!isAdmin) return;
        try {
            const res = await getAuditLogsAPI({ limit: 25 });
            setLogs(res.logs || []);
        } catch {}
    };

    useEffect(() => {
        loadAudit();
        const onSync = () => loadAudit();
        window.addEventListener('clb:sync', onSync);
        return () => window.removeEventListener('clb:sync', onSync);
    }, [isAdmin]);

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setMsg('');
        setErr('');
        try {
            const res = await updateProfile(profile);
            setMsg(res.message || 'Cập nhật hồ sơ thành công.');
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Cập nhật hồ sơ thất bại.');
        }
    };

    const handleChangePass = async (e) => {
        e.preventDefault();
        setMsg('');
        setErr('');
        if (passwords.newPassword !== passwords.confirm) {
            setErr('Mật khẩu xác nhận không khớp.');
            return;
        }
        try {
            const res = await changePasswordAPI({
                currentPassword: passwords.currentPassword,
                newPassword: passwords.newPassword
            });
            setMsg(res.message || 'Đổi mật khẩu thành công.');
            setPasswords({ currentPassword: '', newPassword: '', confirm: '' });
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Đổi mật khẩu thất bại.');
        }
    };

    return (
        <div className="dashboard-content" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {msg && <div className="pending-alert success">{msg}</div>}
            {err && <div className="pending-alert error">{err}</div>}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18 }}>
                <form className="panel" onSubmit={handleSaveProfile} style={{ display: 'grid', gap: 10 }}>
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <User size={18} color="#087bd4" /> Hồ sơ cá nhân
                    </h3>
                    <div style={{ fontSize: 13, color: '#64748b' }}>
                        Email: <strong>{user?.email}</strong> · Ban: <strong>{user?.department?.name || 'Chưa phân Ban'}</strong> · Chức vụ: <strong>{user?.clubPosition}</strong>
                    </div>
                    <input
                        placeholder="Họ và tên"
                        value={profile.fullName}
                        onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                        required
                        style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
                    />
                    <input
                        placeholder="Mã sinh viên"
                        value={profile.studentId}
                        onChange={(e) => setProfile({ ...profile, studentId: e.target.value })}
                        style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
                    />
                    <input
                        placeholder="Số điện thoại"
                        value={profile.phone}
                        onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                        style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
                    />
                    <input
                        placeholder="Khoa / Lớp"
                        value={profile.faculty}
                        onChange={(e) => setProfile({ ...profile, faculty: e.target.value })}
                        style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
                    />
                    <button type="submit" style={{ padding: '10px 16px', borderRadius: 8, border: 'none', background: '#087bd4', color: '#fff', fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, cursor: 'pointer' }}>
                        <Save size={15} /> Lưu hồ sơ
                    </button>
                </form>

                <form className="panel" onSubmit={handleChangePass} style={{ display: 'grid', gap: 10 }}>
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <KeyRound size={18} color="#087f8c" /> Đổi mật khẩu
                    </h3>
                    <input
                        type="password"
                        placeholder="Mật khẩu hiện tại"
                        value={passwords.currentPassword}
                        onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                        required
                        style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
                    />
                    <input
                        type="password"
                        placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
                        value={passwords.newPassword}
                        onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                        required
                        style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
                    />
                    <input
                        type="password"
                        placeholder="Xác nhận mật khẩu mới"
                        value={passwords.confirm}
                        onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                        required
                        style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
                    />
                    <button type="submit" style={{ padding: '10px 16px', borderRadius: 8, border: 'none', background: '#087f8c', color: '#fff', fontWeight: 700, cursor: 'pointer', marginTop: 'auto' }}>
                        Cập nhật mật khẩu
                    </button>
                </form>
            </div>

            {isAdmin && (
                <section className="panel">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <ShieldCheck size={18} color="#087bd4" /> Nhật ký hoạt động hệ thống (Audit Logs)
                        </h3>
                        <button onClick={loadAudit} style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                            <RefreshCw size={14} /> Làm mới
                        </button>
                    </div>
                    {logs.length === 0 ? (
                        <p style={{ color: '#64748b' }}>Chưa có bản ghi nhật ký nào.</p>
                    ) : (
                        <div className="pending-table-wrap">
                            <table className="pending-table">
                                <thead>
                                    <tr>
                                        <th>Thời gian</th>
                                        <th>Người thực hiện</th>
                                        <th>Hành động</th>
                                        <th>Chi tiết</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {logs.map((l) => (
                                        <tr key={l._id}>
                                            <td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>{new Date(l.createdAt).toLocaleString('vi-VN')}</td>
                                            <td><strong>{l.actorName}</strong></td>
                                            <td><code>{l.action}</code></td>
                                            <td style={{ fontSize: 13 }}>{l.details}</td>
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
