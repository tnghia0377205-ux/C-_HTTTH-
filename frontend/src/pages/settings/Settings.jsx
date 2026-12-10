import React, { useEffect, useState } from 'react';
import { User, KeyRound, ShieldCheck, Save, RefreshCw } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { changePasswordAPI } from '../../services/authService.js';
import { getAuditLogsAPI } from '../../services/dashboardService.js';

const ACTION_LABELS = {
    LOGIN_SUCCESS: { label: 'Đăng nhập hệ thống', bg: '#eff6ff', color: '#0f62c9' },
    LOGIN_FAILED: { label: 'Đăng nhập thất bại', bg: '#fef2f2', color: '#dc2626' },
    REGISTER_MEMBER: { label: 'Đăng ký thành viên', bg: '#eff6ff', color: '#0f62c9' },
    UPDATE_PROFILE: { label: 'Cập nhật hồ sơ cá nhân', bg: '#f1f5f9', color: '#334155' },
    CHANGE_PASSWORD: { label: 'Đổi mật khẩu', bg: '#fef3c7', color: '#b45309' },
    REQUEST_PASSWORD_RESET: { label: 'Yêu cầu khôi phục mật khẩu', bg: '#fef3c7', color: '#b45309' },
    RESET_PASSWORD_OTP: { label: 'Đặt lại mật khẩu qua OTP', bg: '#fef3c7', color: '#b45309' },
    CREATE_MEMBER: { label: 'Thêm thành viên mới', bg: '#ecfdf5', color: '#047857' },
    UPDATE_MEMBER: { label: 'Cập nhật thành viên', bg: '#eff6ff', color: '#0f62c9' },
    DELETE_MEMBER: { label: 'Xóa thành viên', bg: '#fef2f2', color: '#dc2626' },
    APPROVE_MEMBER: { label: 'Phê duyệt thành viên', bg: '#ecfdf5', color: '#047857' },
    REJECT_MEMBER: { label: 'Từ chối thành viên', bg: '#fef2f2', color: '#dc2626' },
    LOCK_MEMBER: { label: 'Khóa tài khoản', bg: '#fef2f2', color: '#dc2626' },
    UNLOCK_MEMBER: { label: 'Mở khóa tài khoản', bg: '#ecfdf5', color: '#047857' },
    CREATE_DEPARTMENT: { label: 'Tạo Ban chuyên môn', bg: '#ecfdf5', color: '#047857' },
    UPDATE_DEPARTMENT: { label: 'Cập nhật Ban chuyên môn', bg: '#eff6ff', color: '#0f62c9' },
    DELETE_DEPARTMENT: { label: 'Xóa Ban chuyên môn', bg: '#fef2f2', color: '#dc2626' },
    ASSIGN_DEPARTMENT_MEMBER: { label: 'Điều phối thành viên vào Ban', bg: '#eff6ff', color: '#0d7a82' },
    CREATE_ACTIVITY: { label: 'Tạo hoạt động mới', bg: '#ecfdf5', color: '#047857' },
    UPDATE_ACTIVITY: { label: 'Cập nhật hoạt động', bg: '#eff6ff', color: '#0f62c9' },
    DELETE_ACTIVITY: { label: 'Xóa hoạt động', bg: '#fef2f2', color: '#dc2626' },
    ATTENDANCE_QR_SCAN: { label: 'Điểm danh quét QR', bg: '#ecfdf5', color: '#047857' },
    ATTENDANCE_MANUAL: { label: 'Điểm danh thủ công', bg: '#eff6ff', color: '#0f62c9' },
    ATTENDANCE_EVENT_QR: { label: 'Tự check-in bằng QR sự kiện', bg: '#ecfdf5', color: '#0d7a82' },
    DELETE_ATTENDANCE: { label: 'Hủy lượt điểm danh', bg: '#fef2f2', color: '#dc2626' },
    ISSUE_CERTIFICATE: { label: 'Cấp chứng nhận', bg: '#ecfdf5', color: '#047857' },
    ISSUE_CERTIFICATE_BATCH: { label: 'Cấp chứng nhận hàng loạt', bg: '#ecfdf5', color: '#047857' },
    FINANCE_CREATE: { label: 'Ghi nhận thu chi quỹ', bg: '#ecfdf5', color: '#047857' },
    FINANCE_UPDATE: { label: 'Cập nhật giao dịch quỹ', bg: '#eff6ff', color: '#0f62c9' },
    FINANCE_DELETE: { label: 'Xóa giao dịch quỹ', bg: '#fef2f2', color: '#dc2626' },
    TASK_CREATE: { label: 'Giao nhiệm vụ sự kiện', bg: '#eff6ff', color: '#0f62c9' },
    TASK_UPDATE: { label: 'Cập nhật nhiệm vụ', bg: '#eff6ff', color: '#0d7a82' },
    TASK_DELETE: { label: 'Xóa nhiệm vụ sự kiện', bg: '#fef2f2', color: '#dc2626' },
    CREATE_POST: { label: 'Đăng bài viết mới', bg: '#ecfdf5', color: '#047857' },
    UPDATE_POST: { label: 'Cập nhật bài viết', bg: '#eff6ff', color: '#0f62c9' },
    DELETE_POST: { label: 'Xóa bài viết', bg: '#fef2f2', color: '#dc2626' },
    SUBMIT_RECRUITMENT: { label: 'Nộp đơn tuyển thành viên', bg: '#eff6ff', color: '#0f62c9' },
    REVIEW_RECRUITMENT: { label: 'Xét duyệt hồ sơ ứng tuyển', bg: '#eff6ff', color: '#0d7a82' }
};

const getActionMeta = (action) => ACTION_LABELS[action] || {
    label: action || 'Thao tác hệ thống',
    bg: '#f1f5f9',
    color: '#334155'
};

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
                            <ShieldCheck size={18} color="#0f62c9" /> Nhật ký hoạt động hệ thống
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
                                    {logs.map((l) => {
                                        const actionMeta = getActionMeta(l.action);
                                        return (
                                            <tr key={l._id}>
                                                <td style={{ whiteSpace: 'nowrap', fontSize: 12.5, color: '#64748b' }}>
                                                    {new Date(l.createdAt).toLocaleString('vi-VN')}
                                                </td>
                                                <td><strong>{l.actorName}</strong></td>
                                                <td>
                                                    <span style={{
                                                        display: 'inline-block',
                                                        padding: '4px 10px',
                                                        borderRadius: 99,
                                                        fontSize: 12,
                                                        fontWeight: 600,
                                                        background: actionMeta.bg,
                                                        color: actionMeta.color,
                                                        whiteSpace: 'nowrap'
                                                    }}>
                                                        {actionMeta.label}
                                                    </span>
                                                </td>
                                                <td style={{ fontSize: 13 }}>{l.details}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            )}
        </div>
    );
}
