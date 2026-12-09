import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { Heart, User, Mail, Lock, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import './Register.css';

export default function Register() {
    const { register } = useAuth();
    const navigate = useNavigate();

    const [form, setForm] = useState({
        fullName: '',
        email: '',
        password: '',
        confirmPassword: ''
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (form.fullName.trim().length < 2) {
            setError('Vui lòng nhập họ tên hợp lệ.');
            return;
        }

        if (form.password.length < 6) {
            setError('Mật khẩu phải có ít nhất 6 ký tự.');
            return;
        }

        if (form.password !== form.confirmPassword) {
            setError('Mật khẩu xác nhận không khớp.');
            return;
        }

        try {
            setLoading(true);

            const result = await register(
                form.fullName.trim(),
                form.email.trim(),
                form.password
            );

            setSuccess(
                result.message ||
                'Đăng ký thành công. Vui lòng chờ Ban Chủ nhiệm duyệt tài khoản.'
            );

            setForm({
                fullName: '',
                email: '',
                password: '',
                confirmPassword: ''
            });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Đăng ký thất bại. Vui lòng thử lại.'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="register-page">
            <div className="register-card">
                <div className="register-heading">
                    <div className="register-logo">
                        <Heart size={28} fill="currentColor" />
                    </div>
                    <h1>Đăng ký thành viên</h1>
                    <p>Gia nhập CLB Dấu Chân Tình Nguyện</p>
                </div>

                {error && (
                    <div className="register-message register-error">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="register-message register-success">
                        {success}
                        <p>
                            Bạn có thể quay lại trang đăng nhập sau khi
                            tài khoản được Ban Chủ nhiệm phê duyệt.
                        </p>
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="register-field">
                        <label>Họ và tên</label>
                        <div className="register-input">
                            <User size={19} />
                            <input
                                name="fullName"
                                value={form.fullName}
                                onChange={handleChange}
                                placeholder="Nhập họ và tên"
                                autoComplete="name"
                                required
                            />
                        </div>
                    </div>

                    <div className="register-field">
                        <label>Địa chỉ email</label>
                        <div className="register-input">
                            <Mail size={19} />
                            <input
                                name="email"
                                type="email"
                                value={form.email}
                                onChange={handleChange}
                                placeholder="Nhập email của bạn"
                                autoComplete="email"
                                required
                            />
                        </div>
                    </div>

                    <div className="register-field">
                        <label>Mật khẩu</label>
                        <div className="register-input">
                            <Lock size={19} />
                            <input
                                name="password"
                                type={showPassword ? 'text' : 'password'}
                                value={form.password}
                                onChange={handleChange}
                                placeholder="Ít nhất 6 ký tự"
                                autoComplete="new-password"
                                required
                            />
                            <button
                                type="button"
                                className="register-eye"
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    <div className="register-field">
                        <label>Xác nhận mật khẩu</label>
                        <div className="register-input">
                            <Lock size={19} />
                            <input
                                name="confirmPassword"
                                type={showConfirm ? 'text' : 'password'}
                                value={form.confirmPassword}
                                onChange={handleChange}
                                placeholder="Nhập lại mật khẩu"
                                autoComplete="new-password"
                                required
                            />
                            <button
                                type="button"
                                className="register-eye"
                                onClick={() => setShowConfirm(!showConfirm)}
                            >
                                {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="register-submit"
                        disabled={loading || !!success}
                    >
                        {loading ? 'ĐANG ĐĂNG KÝ...' : 'TẠO TÀI KHOẢN'}
                    </button>
                </form>

                <div className="register-note">
                    Tài khoản mới sẽ ở trạng thái chờ Ban Chủ nhiệm duyệt.
                </div>

                <Link to="/login" className="register-back">
                    <ArrowLeft size={17} />
                    Quay lại đăng nhập
                </Link>
            </div>
        </div>
    );
}
