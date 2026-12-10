import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, HeartHandshake, KeyRound, Mail, Lock, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { forgotPasswordAPI, resetPasswordAPI } from '../../services/authService.js';
import './Register.css';

export default function ForgotPassword() {
    const [step, setStep] = useState(1);
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const handleSendOtp = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        setError('');
        setMessage('');
        try {
            setLoading(true);
            const res = await forgotPasswordAPI(email.trim());
            setMessage(res.message || 'Mã OTP được gửi thành công.');
            setStep(2);
        } catch (err) {
            setError(err.response?.data?.message || 'Email này chưa đăng ký tài khoản.');
        } finally {
            setLoading(false);
        }
    };

    const handleReset = async (e) => {
        e.preventDefault();
        setError('');
        setMessage('');
        if (newPassword.length < 6) {
            setError('Mật khẩu mới phải có ít nhất 6 ký tự.');
            return;
        }
        try {
            setLoading(true);
            const res = await resetPasswordAPI({
                email: email.trim(),
                otp: otp.trim(),
                newPassword
            });
            setMessage(res.message || 'Đặt lại mật khẩu thành công.');
            setStep(3);
        } catch (err) {
            setError(err.response?.data?.message || 'Mã OTP không đúng hoặc đã hết hạn.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="register-page">
            <div className="register-card" style={{ maxWidth: 460 }}>
                <div className="register-heading">
                    <div className="register-logo">
                        <HeartHandshake size={24} strokeWidth={1.85} />
                    </div>
                    <h1>Khôi phục mật khẩu</h1>
                    <p>CLB Dấu Chân Tình Nguyện</p>
                </div>

                {error && <div className="register-message register-error">{error}</div>}
                {message && <div className="register-message register-success">{message}</div>}

                {step === 1 && (
                    <form onSubmit={handleSendOtp}>
                        <div className="register-field">
                            <label htmlFor="forgot-email">Email đã đăng ký</label>
                            <div className="register-input">
                                <Mail size={18} />
                                <input
                                    id="forgot-email"
                                    type="email"
                                    placeholder="Nhập email đã đăng ký"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                        <button className="register-submit" disabled={loading} type="submit">
                            {loading ? 'ĐANG GỬI...' : 'GỬI MÃ OTP KHÔI PHỤC'}
                        </button>
                    </form>
                )}

                {step === 2 && (
                    <form onSubmit={handleReset}>
                        <div className="register-field">
                            <label htmlFor="forgot-otp">Mã OTP 6 chữ số</label>
                            <div className="register-input">
                                <KeyRound size={18} />
                                <input
                                    id="forgot-otp"
                                    type="text"
                                    placeholder="Nhập mã OTP từ email"
                                    value={otp}
                                    onChange={(e) => setOtp(e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                        <div className="register-field">
                            <label htmlFor="forgot-new-password">Mật khẩu mới (tối thiểu 6 ký tự)</label>
                            <div className="register-input">
                                <Lock size={18} />
                                <input
                                    id="forgot-new-password"
                                    type={showPassword ? 'text' : 'password'}
                                    placeholder="Nhập mật khẩu mới"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    required
                                />
                                <button
                                    type="button"
                                    className="register-eye"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    aria-label="Hiện hoặc ẩn mật khẩu"
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>
                        <button className="register-submit" disabled={loading} type="submit">
                            {loading ? 'ĐANG XÁC NHẬN...' : 'ĐẶT LẠI MẬT KHẨU'}
                        </button>
                        <div style={{ textAlign: 'center', marginTop: 12 }}>
                            <button
                                type="button"
                                disabled={loading}
                                onClick={handleSendOtp}
                                style={{ background: 'none', border: 'none', color: '#0f62c9', fontSize: 13.5, fontWeight: 600, cursor: 'pointer' }}
                            >
                                Gửi lại mã OTP
                            </button>
                        </div>
                    </form>
                )}

                {step === 3 && (
                    <div style={{ textAlign: 'center', padding: '12px 0' }}>
                        <CheckCircle2 size={44} color="#0d7a82" style={{ margin: '0 auto 10px' }} />
                        <p style={{ color: '#475569', marginBottom: 12 }}>
                            Bạn có thể đăng nhập bằng mật khẩu mới ngay bây giờ.
                        </p>
                    </div>
                )}

                <Link to="/login" className="register-back">
                    <ArrowLeft size={16} />
                    Quay lại trang đăng nhập
                </Link>
            </div>
        </div>
    );
}
