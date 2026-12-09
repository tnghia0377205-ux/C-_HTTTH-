import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';

export default function Sidebar() {
    const { user, logout, isAdmin, isOrganizer } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const roleText = isAdmin
        ? 'Ban Chủ nhiệm'
        : user?.role === 'board_leader'
        ? 'Trưởng ban / Điều phối'
        : 'Thành viên';

    return (
        <aside className="sidebar">
            <div className="brand">
                <div className="brand-logo">CLB</div>
                <div>
                    <h2>DẤU CHÂN TÌNH NGUYỆN</h2>
                    <p>HỆ THỐNG QUẢN LÝ</p>
                </div>
            </div>

            <nav className="sidebar-nav">
                <NavLink to="/" end>
                    ▦ Tổng quan
                </NavLink>

                <NavLink to="/departments">
                    ❖ Ban / Nhóm cộng đồng
                </NavLink>

                {isOrganizer && (
                    <>
                        <NavLink to="/members">
                            ♙ Quản lý thành viên
                        </NavLink>
                        {isAdmin && (
                            <NavLink to="/members/pending">
                                ✓ Duyệt thành viên
                            </NavLink>
                        )}
                        <NavLink to="/recruitment">
                            ✚ Tuyển thành viên
                        </NavLink>
                    </>
                )}

                <NavLink to="/activities">
                    ▣ Hoạt động &amp; Sự kiện
                </NavLink>

                {isOrganizer && (
                    <NavLink to="/attendance">
                        ▤ Quản lý điểm danh
                    </NavLink>
                )}

                {!isAdmin && (
                    <NavLink to="/my-qr">
                        ▦ Mã QR của tôi
                    </NavLink>
                )}

                <NavLink to="/certificates">
                    ▧ {isAdmin ? 'Chứng nhận' : 'Chứng nhận của tôi'}
                </NavLink>

                <NavLink to="/posts">
                    ▤ Cộng đồng &amp; Tin tức
                </NavLink>

                <NavLink to="/settings">
                    ⚙ Hồ sơ &amp; Cài đặt
                </NavLink>
            </nav>

            <div className="sidebar-bottom">
                <div className="user-info">
                    <div className="user-avatar">
                        {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                    <div>
                        <strong>{user?.fullName}</strong>
                        <p>{roleText}</p>
                    </div>
                </div>

                <button className="logout-button" onClick={handleLogout}>
                    Đăng xuất
                </button>
            </div>
        </aside>
    );
}
