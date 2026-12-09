import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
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
                <p>Dấu Chân Tình Nguyện · {user?.department?.name || 'Cộng đồng & Sự kiện Sinh viên'}</p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ position: 'relative' }}>
                    <button
                        type="button"
                        onClick={() => setOpen((v) => !v)}
                        aria-label="Thông báo"
                        style={{
                            position: 'relative',
                            width: 38,
                            height: 38,
                            borderRadius: 10,
                            border: '1px solid #dbeafe',
                            background: '#fff',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}
                    >
                        <Bell size={18} color="#087bd4" />
                        {unreadCount > 0 && (
                            <span style={{
                                position: 'absolute',
                                top: -5,
                                right: -5,
                                background: '#ef4444',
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
                            width: 320,
                            maxHeight: 380,
                            overflowY: 'auto',
                            background: '#fff',
                            border: '1px solid #e2e8f0',
                            borderRadius: 12,
                            boxShadow: '0 12px 30px rgba(15,23,42,0.14)',
                            zIndex: 50,
                            padding: 12
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                <strong>Thông báo ({unreadCount})</strong>
                                {unreadCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={handleReadAll}
                                        style={{ background: 'none', border: 'none', color: '#087bd4', fontSize: 12, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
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
                                                padding: 9,
                                                borderRadius: 8,
                                                background: n.isRead ? '#f8fafc' : '#eff6ff',
                                                cursor: 'pointer',
                                                border: '1px solid #e2e8f0',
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

                <div className="header-user">
                    Xin chào, {user?.fullName}
                </div>
            </div>
        </header>
    );
}
