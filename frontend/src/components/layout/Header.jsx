import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, Settings as SettingsIcon } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import {
    getNotificationsAPI,
    markNotificationReadAPI,
    markAllNotificationsReadAPI
} from '../../services/dashboardService.js';

const getPageMeta = (pathname, { isAdmin, isOrganizer }) => {
    if (pathname === '/') {
        return {
            title: 'Tổng quan điều hành',
            subtitle: 'Theo dõi chỉ số thành viên, hoạt động và kết quả tham gia'
        };
    }
    if (pathname.startsWith('/departments')) {
        return {
            title: 'Ban chuyên môn',
            subtitle: 'Cơ cấu tổ chức, phân công Ban chủ nhiệm và điều phối thành viên'
        };
    }
    if (pathname === '/members/pending') {
        return {
            title: 'Phê duyệt thành viên',
            subtitle: 'Xét duyệt tài khoản đăng ký mới chờ kích hoạt'
        };
    }
    if (pathname === '/members/create') {
        return {
            title: 'Thêm thành viên mới',
            subtitle: 'Tạo tài khoản và phân bổ vào Ban chuyên môn'
        };
    }
    if (pathname.startsWith('/members/edit/')) {
        return {
            title: 'Cập nhật hồ sơ thành viên',
            subtitle: 'Chỉnh sửa thông tin cá nhân, chức vụ và trạng thái tài khoản'
        };
    }
    if (pathname.startsWith('/members/')) {
        return {
            title: 'Hồ sơ thành viên',
            subtitle: 'Chi tiết thông tin, điểm rèn luyện, mã QR và lịch sử tham gia'
        };
    }
    if (pathname.startsWith('/members')) {
        return {
            title: 'Quản lý thành viên',
            subtitle: 'Tra cứu, lọc theo Ban và cập nhật trạng thái tài khoản CLB'
        };
    }
    if (pathname.startsWith('/recruitment')) {
        return {
            title: 'Tuyển thành viên và CTV',
            subtitle: 'Tiếp nhận hồ sơ ứng tuyển, hẹn phỏng vấn và kích hoạt tài khoản'
        };
    }
    if (pathname.startsWith('/activities/')) {
        return {
            title: 'Chi tiết hoạt động',
            subtitle: 'Thông tin chương trình, danh sách đăng ký và đối chiếu điểm danh'
        };
    }
    if (pathname.startsWith('/activities')) {
        return {
            title: 'Hoạt động và Sự kiện',
            subtitle: isOrganizer
                ? 'Tạo, điều phối lịch trình và theo dõi điểm danh các chương trình'
                : 'Khám phá và đăng ký tham gia các chiến dịch thiện nguyện của CLB'
        };
    }
    if (pathname.startsWith('/attendance')) {
        return {
            title: 'Điểm danh sự kiện',
            subtitle: 'Quét mã QR thành viên, kiểm soát tham gia và xuất báo cáo Excel'
        };
    }
    if (pathname.startsWith('/my-qr')) {
        return {
            title: 'Mã QR cá nhân',
            subtitle: 'Sử dụng mã định danh để check-in nhanh tại các hoạt động'
        };
    }
    if (pathname.startsWith('/certificates')) {
        return {
            title: isAdmin ? 'Quản lý chứng nhận' : 'Chứng nhận của tôi',
            subtitle: isAdmin
                ? 'Theo dõi tỷ lệ tham gia và cấp chứng nhận hoàn thành cho thành viên'
                : 'Theo dõi điều kiện xét duyệt và tải giấy chứng nhận tham gia'
        };
    }
    if (pathname.startsWith('/posts')) {
        return {
            title: 'Cộng đồng và Tin tức',
            subtitle: 'Cập nhật thông báo, bài viết và khoảnh khắc hoạt động của CLB'
        };
    }
    if (pathname.startsWith('/finance')) {
        return {
            title: 'Tài chính và Quỹ CLB',
            subtitle: 'Quản lý thu chi minh bạch theo Ban chuyên môn và từng sự kiện'
        };
    }
    if (pathname.startsWith('/settings')) {
        return {
            title: 'Hồ sơ và Cài đặt',
            subtitle: 'Quản lý thông tin cá nhân, bảo mật tài khoản và nhật ký hệ thống'
        };
    }
    return {
        title: 'Dấu Chân Tình Nguyện',
        subtitle: 'Hệ thống quản lý câu lạc bộ sinh viên'
    };
};

export default function Header() {
    const { isAdmin, isOrganizer } = useAuth();
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const dropdownRef = useRef(null);

    const meta = getPageMeta(pathname, { isAdmin, isOrganizer });

    const loadNotifications = async () => {
        try {
            const res = await getNotificationsAPI();
            setNotifications(res.notifications || []);
            setUnreadCount(res.unreadCount || 0);
        } catch {}
    };

    useEffect(() => {
        loadNotifications();
        const onSync = () => loadNotifications();
        window.addEventListener('clb:sync', onSync);
        const timer = setInterval(loadNotifications, 45000);
        return () => {
            window.removeEventListener('clb:sync', onSync);
            clearInterval(timer);
        };
    }, []);

    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setOpen(false);
        };
        const onClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        document.addEventListener('mousedown', onClickOutside);
        return () => {
            window.removeEventListener('keydown', onKeyDown);
            document.removeEventListener('mousedown', onClickOutside);
        };
    }, [open]);

    const handleClickItem = async (item) => {
        try {
            if (!item.isRead) {
                await markNotificationReadAPI(item._id);
                setNotifications((prev) => prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n)));
                setUnreadCount((c) => Math.max(0, c - 1));
            }
        } catch {}
        setOpen(false);
        if (item.link) navigate(item.link);
    };

    const handleReadAll = async () => {
        try {
            await markAllNotificationsReadAPI();
            setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
            setUnreadCount(0);
        } catch {}
    };

    return (
        <header className="top-header" style={{ position: 'relative' }}>
            <div>
                <h2>{meta.title}</h2>
                <p>{meta.subtitle}</p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div ref={dropdownRef} style={{ position: 'relative' }}>
                    <button
                        type="button"
                        onClick={() => setOpen((v) => !v)}
                        aria-label="Thông báo"
                        aria-expanded={open}
                        style={{
                            position: 'relative',
                            width: 38,
                            height: 38,
                            borderRadius: 10,
                            border: '1px solid rgba(15, 23, 42, 0.1)',
                            background: '#fff',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)'
                        }}
                    >
                        <Bell size={18} strokeWidth={1.75} color="#0f62c9" />
                        {unreadCount > 0 && (
                            <span style={{
                                position: 'absolute',
                                top: -5,
                                right: -5,
                                background: '#dc2626',
                                color: '#fff',
                                fontSize: 11,
                                fontWeight: 700,
                                borderRadius: 99,
                                minWidth: 18,
                                height: 18,
                                padding: '0 4px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}>
                                {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                        )}
                    </button>

                    {open && (
                        <div style={{
                            position: 'absolute',
                            right: 0,
                            top: 46,
                            width: 330,
                            maxHeight: 380,
                            overflowY: 'auto',
                            background: '#fff',
                            border: '1px solid rgba(15, 23, 42, 0.1)',
                            borderRadius: 12,
                            boxShadow: '0 14px 32px rgba(15, 23, 42, 0.14)',
                            zIndex: 50,
                            padding: 12
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                <strong style={{ fontSize: 13.5 }}>Thông báo ({unreadCount})</strong>
                                {unreadCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={handleReadAll}
                                        style={{ background: 'none', border: 'none', color: '#0f62c9', fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                                    >
                                        <CheckCheck size={14} /> Đọc hết
                                    </button>
                                )}
                            </div>
                            {notifications.length === 0 ? (
                                <p style={{ fontSize: 13, color: '#64748b', padding: '10px 0' }}>Chưa có thông báo nào.</p>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                    {notifications.map((n) => (
                                        <div
                                            key={n._id}
                                            onClick={() => handleClickItem(n)}
                                            style={{
                                                padding: 10,
                                                borderRadius: 9,
                                                background: n.isRead ? '#f8fafc' : '#eff6ff',
                                                cursor: 'pointer',
                                                border: '1px solid rgba(15, 23, 42, 0.07)',
                                                fontSize: 12.5
                                            }}
                                        >
                                            <div style={{ fontWeight: n.isRead ? 600 : 700, color: '#0f172a' }}>{n.title}</div>
                                            <div style={{ color: '#475569', marginTop: 2 }}>{n.message}</div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <button
                    type="button"
                    className="header-user"
                    onClick={() => navigate('/settings')}
                    title="Cài đặt tài khoản"
                >
                    <SettingsIcon size={15} strokeWidth={1.75} color="#0f62c9" />
                    <span>Cài đặt</span>
                </button>
            </div>
        </header>
    );
}
