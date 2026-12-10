import React, { useEffect, useState } from 'react';
import {
    CalendarDays,
    MapPin,
    Clock,
    Search,
    CheckCircle,
    XCircle,
    RefreshCw,
    Award,
    Users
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
                'Không thể tải danh sách hoạt động.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
        const onSync = () => loadData();
        window.addEventListener('clb:sync', onSync);
        return () => window.removeEventListener('clb:sync', onSync);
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

            setMessage(result.message || 'Đăng ký tham gia thành công.');
            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Đăng ký thất bại.'
            );
        } finally {
            setProcessing('');
        }
    };

    const handleCancel = async (activityId) => {
        if (!window.confirm('Bạn có chắc muốn hủy đăng ký hoạt động này?')) {
            return;
        }

        try {
            setProcessing(activityId);
            setMessage('');
            setError('');

            const result = await cancelActivityRegistrationAPI(activityId);

            setMessage(result.message || 'Đã hủy đăng ký tham gia.');
            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Không thể hủy đăng ký.'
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
        `${activity.title || ''} ${activity.location || ''} ${activity.organizerDepartment?.name || ''}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    const formatDate = (date) => {
        if (!date) return 'Chưa cập nhật';
        return new Date(date).toLocaleString('vi-VN');
    };

    const statusLabels = {
        upcoming: 'Sắp diễn ra',
        ongoing: 'Đang diễn ra',
        completed: 'Đã kết thúc',
        cancelled: 'Đã hủy'
    };

    return (
        <div className="member-activities-page">
            <div className="member-activities-header">
                <div>
                    <span className="member-activities-eyebrow">
                        Hoạt động Câu lạc bộ
                    </span>
                    <h1>Hoạt động và Sự kiện</h1>
                    <p>Khám phá và đăng ký tham gia các chiến dịch thiện nguyện của CLB</p>
                </div>

                <button
                    className="member-refresh-btn"
                    onClick={loadData}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    Làm mới
                </button>
            </div>

            <div className="member-activity-stats">
                <div className="member-activity-stat">
                    <span>Tổng hoạt động</span>
                    <strong>{activities.length}</strong>
                </div>
                <div className="member-activity-stat">
                    <span>Đã đăng ký</span>
                    <strong>{registrations.length}</strong>
                </div>
                <div className="member-activity-stat">
                    <span>Đang mở đăng ký</span>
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
                        placeholder="Tìm kiếm hoạt động"
                    />
                </div>
                <span>{filteredActivities.length} hoạt động</span>
            </div>

            {loading ? (
                <div className="member-activity-empty">
                    Đang tải dữ liệu...
                </div>
            ) : filteredActivities.length === 0 ? (
                <div className="member-activity-empty">
                    <CalendarDays size={42} />
                    <h3>Chưa có hoạt động nào</h3>
                    <p>Hiện tại CLB chưa có hoạt động phù hợp.</p>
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
                                            Đã đăng ký
                                        </span>
                                    )}
                                </div>

                                <h3>{activity.title}</h3>

                                <p className="member-activity-description">
                                    {activity.description || 'Chưa có mô tả cho hoạt động này.'}
                                </p>

                                <div className="member-activity-info">
                                    <div>
                                        <MapPin size={17} />
                                        <span>{activity.location || 'Chưa cập nhật địa điểm'}</span>
                                    </div>
                                    <div>
                                        <CalendarDays size={17} />
                                        <span>{formatDate(activity.startTime)}</span>
                                    </div>
                                    <div>
                                        <Clock size={17} />
                                        <span>Kết thúc: {formatDate(activity.endTime)}</span>
                                    </div>
                                    <div>
                                        <Users size={17} />
                                        <span>
                                            {activity.organizerDepartment?.name || 'Toàn CLB'} · {activity.registeredCount ?? 0}
                                            {activity.maxParticipants > 0 ? `/${activity.maxParticipants}` : ''} đăng ký
                                        </span>
                                    </div>
                                    <div>
                                        <Award size={17} />
                                        <span>+{activity.points ?? 5} điểm CTXH</span>
                                    </div>
                                </div>

                                {status === 'upcoming' && (
                                    isRegistered ? (
                                        <button
                                            className="member-cancel-btn"
                                            disabled={isProcessing}
                                            onClick={() => handleCancel(id)}
                                        >
                                            {isProcessing ? 'Đang xử lý...' : 'Hủy đăng ký'}
                                        </button>
                                    ) : (
                                        <button
                                            className="member-register-btn"
                                            disabled={isProcessing}
                                            onClick={() => handleRegister(id)}
                                        >
                                            {isProcessing ? 'Đang xử lý...' : 'Đăng ký tham gia'}
                                        </button>
                                    )
                                )}

                                {status === 'ongoing' && (
                                    <button className="member-disabled-btn" disabled>
                                        Hoạt động đang diễn ra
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
                                    style={{
                                        marginTop: 8,
                                        width: '100%',
                                        padding: '9px 12px',
                                        borderRadius: 8,
                                        border: '1px solid rgba(15, 23, 42, 0.12)',
                                        background: '#f8fafc',
                                        color: '#0f172a',
                                        fontWeight: 600,
                                        cursor: 'pointer'
                                    }}
                                >
                                    Xem chi tiết và Check-in
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}

            <div className="member-my-registrations">
                <h2>Hoạt động đã đăng ký</h2>
                {registrations.length === 0 ? (
                    <p>Bạn chưa đăng ký hoạt động nào.</p>
                ) : (
                    <ul>
                        {registrations.map(item => (
                            <li
                                key={item._id}
                                onClick={() => item.activity?._id && navigate(`/activities/${item.activity._id}`)}
                                style={{ cursor: item.activity?._id ? 'pointer' : 'default' }}
                            >
                                <CheckCircle size={17} />
                                <span>{item.activity?.title || 'Hoạt động không tồn tại'}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
};

export default MemberActivities;
