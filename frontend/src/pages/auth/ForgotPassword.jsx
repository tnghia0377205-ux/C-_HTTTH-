import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Heart, KeyRound, Mail, Lock, CheckCircle2 } from 'lucide-react';
import { forgotPasswordAPI, resetPasswordAPI } from '../../services/authService.js';
import './Register.css';

export default function ForgotPassword() {
    const [step, setStep] = useState(1);
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const handleSendOtp = async (e) => {
        e.preventDefault();
        setError('');
        setMessage('');
        try {
            setLoading(true);
            const res = await forgotPasswordAPI(email.trim());
            setMessage(res.message || 'Đã gửi mã OTP tới email của bạn.');
            setStep(2);
        } catch (err) {
            setError(err.response?.data?.message || 'Không thể gửi mã OTP.');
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
                <div className="register-header">
                    <div className="register-logo"><Heart size={24} fill="currentColor" /></div>
                    <div>
                        <h2>Khôi phục mật khẩu</h2>
                        <p>CLB Dấu Chân Tình Nguyện</p>
                    </div>
                </div>

                {error && <div className="register-error">{error}</div>}
                {message && <div className="register-success">{message}</div>}

                {step === 1 && (
                    <form onSubmit={handleSendOtp} className="register-form">
                        <div className="register-group">
                            <label>Email đã đăng ký</label>
                            <div className="register-input">
                                <Mail size={18} />
                                <input
                                    type="email"
                                    placeholder="nhapemail@example.com"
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
                    <form onSubmit={handleReset} className="register-form">
                        <div className="register-group">
                            <label>Mã OTP 6 chữ số</label>
                            <div className="register-input">
                                <KeyRound size={18} />
                                <input
                                    type="text"
                                    placeholder="Nhập mã OTP từ email"
                                    value={otp}
                                    onChange={(e) => setOtp(e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                        <div className="register-group">
                            <label>Mật khẩu mới (tối thiểu 6 ký tự)</label>
                            <div className="register-input">
                                <Lock size={18} />
                                <input
                                    type="password"
                                    placeholder="Nhập mật khẩu mới"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                        <button className="register-submit" disabled={loading} type="submit">
                            {loading ? 'ĐANG XÁC NHẬN...' : 'ĐẶT LẠI MẬT KHẨU'}
                        </button>
                    </form>
                )}

                {step === 3 && (
                    <div style={{ textAlign: 'center', padding: '16px 0' }}>
                        <CheckCircle2 size={44} color="#087f8c" style={{ margin: '0 auto 10px' }} />
                        <p style={{ marginBottom: 16 }}>Bạn có thể đăng nhập bằng mật khẩu mới ngay bây giờ.</p>
                    </div>
                )}

                <div className="register-footer">
                    <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <ArrowLeft size={16} /> Quay lại trang đăng nhập
                    </Link>
                </div>
            </div>
        </div>
    );
}
