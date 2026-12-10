import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import {
    getNotificationsAPI,
    markNotificationReadAPI,
    markAllNotificationsReadAPI
} from '../../services/dashboardService.js';

export default function Header() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const dropdownRef = useRef(null);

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
                <h2>Hệ thống quản lý CLB</h2>
                <p>
                    Dấu Chân Tình Nguyện
                    {user?.department?.name ? ` — ${user.department.name}` : ' — Cộng đồng và Sự kiện Sinh viên'}
                </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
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
                    title="Hồ sơ và cài đặt"
                >
                    <User size={15} strokeWidth={1.85} color="#0f62c9" />
                    <span>{user?.fullName || 'Tài khoản'}</span>
                </button>
            </div>
        </header>
    );
}
