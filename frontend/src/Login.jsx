import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
    Heart, Mail, Lock, Eye, EyeOff,
    ArrowRight, Users, HandHeart, HeartHandshake
} from 'lucide-react';
import { useAuth } from './contexts/AuthContext.jsx';
import './Login.css';

export default function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!email.trim() || !password) {
            setError('Vui lòng nhập đầy đủ email và mật khẩu.');
            return;
        }

        try {
            setLoading(true);
            const data = await login(email.trim(), password);

            if (data?.user) {
                navigate('/');
            } else {
                setError('Không nhận được thông tin tài khoản.');
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="modern-login">
            <div className="login-orb orb-one"></div>
            <div className="login-orb orb-two"></div>

            <div className="login-container">
                <section className="login-intro">
                    <div className="login-brand">
                        <div className="login-brand-icon">
                            <Heart size={25} fill="currentColor" />
                        </div>
                        <span>DẤU CHÂN TÌNH NGUYỆN</span>
                    </div>

                    <div className="login-intro-content">
                        <span className="login-tag">
                            <HeartHandshake size={16} />
                            KẾT NỐI YÊU THƯƠNG
                        </span>

                        <h1>
                            Làm vì Đam mê,
                            <br />
                            <span>Sống vì Lý tưởng.</span>
                        </h1>

                        <p>
                            Mỗi hành động nhỏ đều có thể tạo nên
                            những thay đổi lớn. Cùng nhau kết nối,
                            sẻ chia và tạo nên những giá trị tốt đẹp
                            cho cộng đồng.
                        </p>

                        <div className="login-features">
                            <div className="login-feature">
                                <div className="feature-icon">
                                    <Users size={21} />
                                </div>
                                <div>
                                    <strong>Kết nối thành viên</strong>
                                    <span>Gắn kết những trái tim tình nguyện</span>
                                </div>
                            </div>

                            <div className="login-feature">
                                <div className="feature-icon">
                                    <HandHeart size={21} />
                                </div>
                                <div>
                                    <strong>Quản lý hoạt động</strong>
                                    <span>Tổ chức và lan tỏa hành động đẹp</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="login-intro-footer">
                        © 2026 Dấu Chân Tình Nguyện. All rights reserved.
                    </div>
                </section>

                <section className="login-form-section">
                    <div className="login-form-card">
                        <div className="form-welcome">
                            <div className="form-icon">
                                <Heart size={25} />
                            </div>
                            <span>CHÀO MỪNG BẠN TRỞ LẠI</span>
                        </div>

                        <h2>Đăng nhập</h2>
                        <p className="form-description">
                            Đăng nhập để tiếp tục sử dụng hệ thống quản lý CLB.
                        </p>

                        {error && (
                            <div className="modern-login-error">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit}>
                            <div className="modern-form-group">
                                <label htmlFor="login-email">Địa chỉ email</label>
                                <div className="modern-input-wrapper">
                                    <Mail size={19} />
                                    <input
                                        id="login-email"
                                        type="email"
                                        placeholder="Nhập email của bạn"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        autoComplete="email"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="modern-form-group">
                                <label htmlFor="login-password">Mật khẩu</label>
                                <div className="modern-input-wrapper">
                                    <Lock size={19} />
                                    <input
                                        id="login-password"
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="Nhập mật khẩu"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        autoComplete="current-password"
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="password-toggle"
                                        onClick={() => setShowPassword(!showPassword)}
                                        aria-label="Hiện hoặc ẩn mật khẩu"
                                    >
                                        {showPassword
                                            ? <EyeOff size={19} />
                                            : <Eye size={19} />
                                        }
                                    </button>
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="modern-login-button"
                                disabled={loading}
                            >
                                {loading ? 'ĐANG ĐĂNG NHẬP...' : 'ĐĂNG NHẬP HỆ THỐNG'}
                                {!loading && <ArrowRight size={19} />}
                            </button>
                        </form>

                        <div
                            className="login-register-link"
                            style={{
                                display: 'flex',
                                justifyContent: 'center',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: '8px 12px',
                                fontSize: '13.5px'
                            }}
                        >
                            <Link to="/forgot-password" style={{ whiteSpace: 'nowrap' }}>
                                Quên mật khẩu
                            </Link>
                            <span aria-hidden="true" style={{ color: '#cbd5e1' }}>·</span>
                            <Link to="/register" style={{ whiteSpace: 'nowrap' }}>
                                Đăng ký thành viên
                            </Link>
                            <span aria-hidden="true" style={{ color: '#cbd5e1' }}>·</span>
                            <Link to="/portal" style={{ whiteSpace: 'nowrap' }}>
                                Cổng thông tin và CTV
                            </Link>
                        </div>
                        <div className="login-security">
                            <Lock size={15} />
                            Thông tin của bạn được bảo vệ an toàn
                        </div>

                        <div className="login-form-footer">
                            Làm Vì Đam Mê - Sống Vì Lý Tưởng
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}




