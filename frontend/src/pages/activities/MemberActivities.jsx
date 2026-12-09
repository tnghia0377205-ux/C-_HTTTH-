import React, { useEffect, useState } from 'react';
import {
    CalendarDays,
    MapPin,
    Clock,
    Search,
    CheckCircle,
    XCircle,
    RefreshCw
} from 'lucide-react';

import { useNavigate } from 'react-router-dom';
import {
    getActivitiesAPI,
    registerActivityAPI,
    cancelActivityRegistrationAPI,
    getMyActivityRegistrationsAPI
} from '../../services/clubActivityService.js';

import './MemberActivities.css';

const getArray = (result) => {
    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.activities)) return result.activities;
    if (Array.isArray(result?.data)) return result.data;
    if (Array.isArray(result?.data?.activities)) return result.data.activities;
    return [];
};

const MemberActivities = () => {
    const navigate = useNavigate();
    const [activities, setActivities] = useState([]);
    const [registrations, setRegistrations] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const loadData = async () => {
        try {
            setLoading(true);
            setError('');

            const [activityResult, registrationResult] = await Promise.all([
                getActivitiesAPI(),
                getMyActivityRegistrationsAPI()
            ]);

            setActivities(getArray(activityResult));
            setRegistrations(getArray(registrationResult));
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Khong the tai danh sach hoạt động'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const registeredIds = registrations
        .map(item => {
            const activity = item.activity;
            return typeof activity === 'object'
                ? activity?._id
                : activity;
        })
        .filter(Boolean);

    const handleRegister = async (activityId) => {
        try {
            setProcessing(activityId);
            setMessage('');
            setError('');

            const result = await registerActivityAPI(activityId);

            setMessage(result.message || 'Đăng ký thành công!');
            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Đăng ký thất bại'
            );
        } finally {
            setProcessing('');
        }
    };

    const handleCancel = async (activityId) => {
        if (!window.confirm('Ban co chac muon hủy đăng ký hoạt động nay?')) {
            return;
        }

        try {
            setProcessing(activityId);
            setMessage('');
            setError('');

            const result = await cancelActivityRegistrationAPI(activityId);

            setMessage(result.message || 'Da hủy đăng ký');
            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Khong the hủy đăng ký'
            );
        } finally {
            setProcessing('');
        }
    };

    const getStatus = (activity) => {
        if (activity.status === 'cancelled') return 'cancelled';

        const now = new Date();
        const start = new Date(activity.startTime);
        const end = new Date(activity.endTime);

        if (now < start) return 'upcoming';
        if (now <= end) return 'ongoing';
        return 'completed';
    };

    const filteredActivities = activities.filter(activity =>
        `${activity.title || ''} ${activity.location || ''}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    const formatDate = (date) => {
        if (!date) return 'Chưa cấp nhat';
        return new Date(date).toLocaleString('vi-VN');
    };

    const statusLabels = {
        upcoming: 'Sắp diễn ra',
        ongoing: 'Dang dien ra',
        completed: 'Đã kết thúc',
        cancelled: 'Da hủy'
    };

    return (
        <div className="member-activities-page">
            <div className="member-activities-header">
                <div>
                    <span className="member-activities-eyebrow">
                        HOẠT ĐỘNG CAU LAC BO
                    </span>
                    <h1>Hoạt động</h1>
                    <p>Kham pha va đăng ký tham gia cac hoạt động cua CLB</p>
                </div>

                <button
                    className="member-refresh-btn"
                    onClick={loadData}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    Lam moi
                </button>
            </div>

            <div className="member-activity-stats">
                <div className="member-activity-stat">
                    <span>Tong hoạt động</span>
                    <strong>{activities.length}</strong>
                </div>
                <div className="member-activity-stat">
                    <span>Da đăng ký</span>
                    <strong>{registrations.length}</strong>
                </div>
                <div className="member-activity-stat">
                    <span>Dang mo</span>
                    <strong>
                        {activities.filter(a => getStatus(a) === 'upcoming').length}
                    </strong>
                </div>
            </div>

            {message && (
                <div className="member-activity-message success">
                    <CheckCircle size={18} />
                    {message}
                </div>
            )}

            {error && (
                <div className="member-activity-message error">
                    <XCircle size={18} />
                    {error}
                </div>
            )}

            <div className="member-activity-toolbar">
                <div className="member-activity-search">
                    <Search size={19} />
                    <input
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Tìm kiếm hoạt động..."
                    />
                </div>
                <span>{filteredActivities.length} hoạt động</span>
            </div>

            {loading ? (
                <div className="member-activity-empty">
                    Dang tai du lieu...
                </div>
            ) : filteredActivities.length === 0 ? (
                <div className="member-activity-empty">
                    <CalendarDays size={42} />
                    <h3>Chua co hoạt động nao</h3>
                    <p>Hien tai CLB chua co hoạt động phu hop.</p>
                </div>
            ) : (
                <div className="member-activity-grid">
                    {filteredActivities.map(activity => {
                        const id = activity._id;
                        const status = getStatus(activity);
                        const isRegistered = registeredIds.includes(id);
                        const isProcessing = processing === id;

                        return (
                            <div className="member-activity-card" key={id}>
                                <div className="member-activity-card-top">
                                    <span className={`member-activity-status ${status}`}>
                                        {statusLabels[status]}
                                    </span>
                                    {isRegistered && (
                                        <span className="member-registered-label">
                                            <CheckCircle size={14} />
                                            Da đăng ký
                                        </span>
                                    )}
                                </div>

                                <h3>{activity.title}</h3>

                                <p className="member-activity-description">
                                    {activity.description || 'Chua co mo ta cho hoạt động nay.'}
                                </p>

                                <div className="member-activity-info">
                                    <div>
                                        <MapPin size={17} />
                                        <span>{activity.location || 'Chưa cấp nhat dia diem'}</span>
                                    </div>
                                    <div>
                                        <CalendarDays size={17} />
                                        <span>{formatDate(activity.startTime)}</span>
                                    </div>
                                    <div>
                                        <Clock size={17} />
                                        <span>Ket thuc: {formatDate(activity.endTime)}</span>
                                    </div>
                                </div>

                                {status === 'upcoming' && (
                                    isRegistered ? (
                                        <button
                                            className="member-cancel-btn"
                                            disabled={isProcessing}
                                            onClick={() => handleCancel(id)}
                                        >
                                            {isProcessing ? 'Dang xu ly...' : 'Hủy đăng ký'}
                                        </button>
                                    ) : (
                                        <button
                                            className="member-register-btn"
                                            disabled={isProcessing}
                                            onClick={() => handleRegister(id)}
                                        >
                                            {isProcessing ? 'Dang xu ly...' : 'Đăng ký tham gia'}
                                        </button>
                                    )
                                )}

                                {status === 'ongoing' && (
                                    <button className="member-disabled-btn" disabled>
                                        Hoạt động dang dien ra
                                    </button>
                                )}

                                {(status === 'completed' || status === 'cancelled') && (
                                    <button className="member-disabled-btn" disabled>
                                        {statusLabels[status]}
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={() => navigate(`/activities/${id}`)}
                                    style={{ marginTop: 8, width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#f8fafc', color: '#0f172a', fontWeight: 600, cursor: 'pointer' }}
                                >
                                    Xem chi tiết &amp; Check-in
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}

            <div className="member-my-registrations">
                <h2>Hoạt động da đăng ký</h2>
                {registrations.length === 0 ? (
                    <p>Ban chua đăng ký hoạt động nao.</p>
                ) : (
                    <ul>
                        {registrations.map(item => (
                            <li key={item._id}>
                                <CheckCircle size={17} />
                                {item.activity?.title || 'Hoạt động khong ton tai'}
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
};

export default MemberActivities;
