import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
    LayoutDashboard,
    Building2,
    Users,
    UserCheck,
    UserPlus,
    CalendarDays,
    ClipboardCheck,
    QrCode,
    Award,
    Newspaper,
    Wallet,
    Settings,
    HeartHandshake,
    LogOut
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';

export default function Sidebar() {
    const { user, logout, isAdmin, isOrganizer } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const roleText = isAdmin
        ? 'Quản trị hệ thống'
        : user?.role === 'board_leader'
        ? 'Trưởng ban chuyên môn'
        : 'Thành viên chính thức';

    const subtitleText =
        user?.department?.name && user?.fullName !== user.department.name
            ? `${roleText} · ${user.department.name}`
            : roleText;

    return (
        <aside className="sidebar">
            <div className="brand">
                <div className="brand-logo" aria-hidden="true">
                    <HeartHandshake size={21} strokeWidth={1.85} />
                </div>
                <div>
                    <h2>Dấu Chân Tình Nguyện</h2>
                    <p>Quản lý CLB Sinh viên</p>
                </div>
            </div>

            <nav className="sidebar-nav">
                <NavLink to="/" end>
                    <LayoutDashboard size={17} strokeWidth={1.75} />
                    <span>Tổng quan</span>
                </NavLink>

                <NavLink to="/departments">
                    <Building2 size={17} strokeWidth={1.75} />
                    <span>Ban chuyên môn</span>
                </NavLink>

                {isOrganizer && (
                    <>
                        <NavLink to="/members">
                            <Users size={17} strokeWidth={1.75} />
                            <span>Quản lý thành viên</span>
                        </NavLink>
                        {isAdmin && (
                            <NavLink to="/members/pending">
                                <UserCheck size={17} strokeWidth={1.75} />
                                <span>Duyệt thành viên</span>
                            </NavLink>
                        )}
                        <NavLink to="/recruitment">
                            <UserPlus size={17} strokeWidth={1.75} />
                            <span>Tuyển thành viên</span>
                        </NavLink>
                    </>
                )}

                <NavLink to="/activities">
                    <CalendarDays size={17} strokeWidth={1.75} />
                    <span>Hoạt động và Sự kiện</span>
                </NavLink>

                {isOrganizer && (
                    <NavLink to="/attendance">
                        <ClipboardCheck size={17} strokeWidth={1.75} />
                        <span>Quản lý điểm danh</span>
                    </NavLink>
                )}

                {!isAdmin && (
                    <NavLink to="/my-qr">
                        <QrCode size={17} strokeWidth={1.75} />
                        <span>Mã QR của tôi</span>
                    </NavLink>
                )}

                <NavLink to="/certificates">
                    <Award size={17} strokeWidth={1.75} />
                    <span>{isAdmin ? 'Chứng nhận' : 'Chứng nhận của tôi'}</span>
                </NavLink>

                <NavLink to="/posts">
                    <Newspaper size={17} strokeWidth={1.75} />
                    <span>Cộng đồng và Tin tức</span>
                </NavLink>

                {isOrganizer && (
                    <NavLink to="/finance">
                        <Wallet size={17} strokeWidth={1.75} />
                        <span>Tài chính và Quỹ CLB</span>
                    </NavLink>
                )}

                <NavLink to="/settings">
                    <Settings size={17} strokeWidth={1.75} />
                    <span>Hồ sơ và Cài đặt</span>
                </NavLink>
            </nav>

            <div className="sidebar-bottom">
                <div
                    className="user-info"
                    role="button"
                    tabIndex={0}
                    onClick={() => navigate('/settings')}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') navigate('/settings');
                    }}
                    title="Mở hồ sơ và cài đặt tài khoản"
                >
                    <div className="user-avatar" aria-hidden="true">
                        {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                    <div className="user-meta">
                        <strong>{user?.fullName || 'Tài khoản'}</strong>
                        <p>{subtitleText}</p>
                    </div>
                </div>

                <button type="button" className="logout-button" onClick={handleLogout}>
                    <LogOut size={15} strokeWidth={1.85} />
                    <span>Đăng xuất</span>
                </button>
            </div>
        </aside>
    );
}
