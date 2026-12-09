import React, { useEffect, useState } from 'react';
import { getMyQRAPI } from '../../services/memberService.js';
import './MyQR.css';

export default function MyQR() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchQR = async () => {
            try {
                const result = await getMyQRAPI();

                if (result.success) {
                    setData(result);
                } else {
                    setError('Không thể tải mã QR cá nhân.');
                }
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    'Không thể kết nối máy chủ. Vui lòng thử lại.'
                );
            } finally {
                setLoading(false);
            }
        };

        fetchQR();
    }, []);

    const handleDownload = () => {
        if (!data?.qrImage) return;

        const link = document.createElement('a');
        link.href = data.qrImage;
        link.download = 'ma-qr-ca-nhan.png';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    if (loading) {
        return (
            <div className="myqr-page">
                <div className="myqr-message">Đang tải mã QR...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="myqr-page">
                <div className="myqr-error">{error}</div>
            </div>
        );
    }

    return (
        <div className="myqr-page">
            <div className="myqr-header">
                <div>
                    <h1>Mã QR của tôi</h1>
                    <p>Mã QR định danh thành viên của CLB</p>
                </div>
            </div>

            <div className="myqr-card">
                <div className="myqr-card-heading">
                    <div className="myqr-avatar">
                        {data.member.fullName?.charAt(0)?.toUpperCase()}
                    </div>

                    <div>
                        <h2>{data.member.fullName}</h2>
                        <p>{data.member.email}</p>
                    </div>
                </div>

                <div className="myqr-image-wrapper">
                    <img
                        src={data.qrImage}
                        alt="Mã QR cá nhân"
                        className="myqr-image"
                    />
                </div>

                <div className="myqr-code">
                    <span>MÃ ĐỊNH DANH</span>
                    <strong>{data.qrCode}</strong>
                </div>

                <button
                    className="myqr-download"
                    onClick={handleDownload}
                >
                    Tải mã QR xuống
                </button>

                <p className="myqr-note">
                    Đây là mã QR cá nhân do hệ thống tự động cấp.
                    Vui lòng lưu lại để sử dụng khi tham gia điểm danh.
                </p>
            </div>
        </div>
    );
}
