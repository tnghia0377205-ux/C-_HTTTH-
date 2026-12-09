import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Plus, Search, CalendarDays, MapPin, Clock3,
    Pencil, Trash2, X, Save, RefreshCw, Eye, QrCode, Users, Award
} from 'lucide-react';

import {
    getActivitiesAPI,
    createActivityAPI,
    updateActivityAPI,
    deleteActivityAPI
} from '../../services/clubActivityService';
import { getDepartmentsAPI } from '../../services/departmentService';

import './ActivityManagement.css';

const emptyForm = {
    title: '',
    description: '',
    category: 'Tình nguyện',
    organizerDepartment: '',
    maxParticipants: 0,
    points: 10,
    location: '',
    startTime: '',
    endTime: '',
    status: 'upcoming'
};

const ACTIVITY_CATEGORIES = ['Tình nguyện', 'Sự kiện', 'Tập huấn', 'Gây quỹ', 'Sinh hoạt CLB'];

const getLocalDateTime = (value) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';

    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

const getActivityArray = (result) => {
    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.activities)) return result.activities;
    if (Array.isArray(result?.data)) return result.data;
    if (Array.isArray(result?.data?.activities)) return result.data.activities;
    return [];
};

const formatDate = (value) => {
    if (!value) return 'Chưa có thời gian';
    return new Date(value).toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
};

const statusInfo = {
    upcoming: { label: 'Sắp diễn ra', className: 'upcoming' },
    ongoing: { label: 'Đang diễn ra', className: 'ongoing' },
    completed: { label: 'Đã kết thúc', className: 'completed' },
    cancelled: { label: 'Đã hủy', className: 'cancelled' }
};

function ActivityList() {
    const navigate = useNavigate();
    const [activities, setActivities] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const loadActivities = async () => {
        try {
            setLoading(true);
            setError('');
            const [actRes, deptRes] = await Promise.all([
                getActivitiesAPI(),
                getDepartmentsAPI().catch(() => ({ departments: [] }))
            ]);
            setActivities(getActivityArray(actRes));
            setDepartments(deptRes.departments || deptRes.data || []);
        } catch (err) {
            setError(err.response?.data?.message || 'Không thể tải danh sách hoạt động.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadActivities();
        const onSync = () => loadActivities();
        window.addEventListener('clb:sync', onSync);
        return () => window.removeEventListener('clb:sync', onSync);
    }, []);

    const filteredActivities = useMemo(() => {
        const keyword = search.trim().toLowerCase();
        if (!keyword) return activities;

        return activities.filter((item) =>
            `${item.title || ''} ${item.location || ''} ${item.description || ''} ${item.category || ''} ${item.organizerDepartment?.name || ''}`
                .toLowerCase()
                .includes(keyword)
        );
    }, [activities, search]);

    const openCreateForm = () => {
        setEditingId(null);
        setForm(emptyForm);
        setError('');
        setMessage('');
        setShowForm(true);
    };

    const openEditForm = (activity) => {
        setEditingId(activity._id);
        setForm({
            title: activity.title || '',
            description: activity.description || '',
            category: activity.category || 'Tình nguyện',
            organizerDepartment: activity.organizerDepartment?._id || activity.organizerDepartment || '',
            maxParticipants: activity.maxParticipants ?? 0,
            points: activity.points ?? 10,
            location: activity.location || '',
            startTime: getLocalDateTime(activity.startTime),
            endTime: getLocalDateTime(activity.endTime),
            status: activity.status || 'upcoming'
        });
        setError('');
        setMessage('');
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setEditingId(null);
        setForm(emptyForm);
        setError('');
    };

    const handleChange = (event) => {
        const { name, value } = event.target;
        setForm((previous) => ({ ...previous, [name]: value }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');
        setMessage('');

        if (!form.title.trim()) {
            setError('Vui lòng nhập tên hoạt động.');
            return;
        }

        if (!form.startTime || !form.endTime) {
            setError('Vui lòng chọn thời gian bắt đầu và kết thúc.');
            return;
        }

        if (new Date(form.endTime) <= new Date(form.startTime)) {
            setError('Thời gian kết thúc phải sau thời gian bắt đầu.');
            return;
        }

        try {
            setSaving(true);

            const payload = {
                title: form.title.trim(),
                description: form.description.trim(),
                category: form.category,
                organizerDepartment: form.organizerDepartment || null,
                maxParticipants: Number(form.maxParticipants) || 0,
                points: Number(form.points) || 0,
                location: form.location.trim(),
                startTime: new Date(form.startTime).toISOString(),
                endTime: new Date(form.endTime).toISOString(),
                ...(editingId ? { status: form.status } : {})
            };

            if (editingId) {
                await updateActivityAPI(editingId, payload);
                setMessage('Cập nhật hoạt động thành công.');
            } else {
                await createActivityAPI(payload);
                setMessage('Tạo hoạt động thành công.');
            }

            closeForm();
            await loadActivities();
        } catch (err) {
            setError(err.response?.data?.message || 'Không thể lưu hoạt động.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (activity) => {
        const confirmed = window.confirm(
            `Bạn có chắc muốn xóa hoạt động "${activity.title}" không?`
        );

        if (!confirmed) return;

        try {
            setError('');
            setMessage('');
            await deleteActivityAPI(activity._id);
            setMessage('Đã xóa hoạt động.');
            await loadActivities();
        } catch (err) {
            setError(err.response?.data?.message || 'Không thể xóa hoạt động. Có thể hoạt động đã có dữ liệu điểm danh.');
        }
    };

    const getStatus = (activity) => {
        if (activity.status === 'cancelled') return statusInfo.cancelled;

        const now = new Date();
        const start = new Date(activity.startTime);
        const end = new Date(activity.endTime);

        if (now < start) return statusInfo.upcoming;
        if (now >= start && now <= end) return statusInfo.ongoing;
        return statusInfo.completed;
    };

    return (
        <div className="activity-page">
            <div className="activity-heading">
                <div>
                    <span className="activity-eyebrow">QUẢN LÝ CÂU LẠC BỘ</span>
                    <h1>Quản lý hoạt động</h1>
                    <p>Tạo và quản lý các chương trình, sự kiện của câu lạc bộ.</p>
                </div>

                <button className="activity-primary-btn" onClick={openCreateForm}>
                    <Plus size={19} />
                    Tạo hoạt động
                </button>
            </div>

            <div className="activity-summary">
                <div className="activity-summary-card">
                    <span>Tổng hoạt động</span>
                    <strong>{activities.length}</strong>
                </div>
                <div className="activity-summary-card">
                    <span>Sắp diễn ra</span>
                    <strong>{activities.filter(a => getStatus(a).className === 'upcoming').length}</strong>
                </div>
                <div className="activity-summary-card">
                    <span>Đang diễn ra</span>
                    <strong>{activities.filter(a => getStatus(a).className === 'ongoing').length}</strong>
                </div>
                <div className="activity-summary-card">
                    <span>Đã kết thúc</span>
                    <strong>{activities.filter(a => getStatus(a).className === 'completed').length}</strong>
                </div>
            </div>

            {message && <div className="activity-alert success">{message}</div>}
            {error && !showForm && <div className="activity-alert error">{error}</div>}

            <div className="activity-toolbar">
                <div className="activity-search">
                    <Search size={19} />
                    <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Tìm theo tên, địa điểm hoạt động..."
                    />
                </div>

                <button className="activity-refresh-btn" onClick={loadActivities} title="Tải lại">
                    <RefreshCw size={18} />
                    Làm mới
                </button>
            </div>

            {showForm && (
                <div className="activity-modal-overlay">
                    <div className="activity-modal">
                        <div className="activity-modal-header">
                            <div>
                                <h2>{editingId ? 'Cập nhật hoạt động' : 'Tạo hoạt động mới'}</h2>
                                <p>Nhập thông tin chương trình của câu lạc bộ.</p>
                            </div>
                            <button className="activity-close-btn" onClick={closeForm}>
                                <X size={21} />
                            </button>
                        </div>

                        {error && <div className="activity-alert error">{error}</div>}

                        <form onSubmit={handleSubmit}>
                            <label>
                                Tên hoạt động <span>*</span>
                                <input
                                    name="title"
                                    value={form.title}
                                    onChange={handleChange}
                                    placeholder="Ví dụ: Chiến dịch Mùa hè xanh"
                                    required
                                />
                            </label>

                            <label>
                                Địa điểm
                                <input
                                    name="location"
                                    value={form.location}
                                    onChange={handleChange}
                                    placeholder="Nhập địa điểm tổ chức"
                                />
                            </label>

                            <div className="activity-form-row">
                                <label>
                                    Phân loại
                                    <select name="category" value={form.category} onChange={handleChange}>
                                        {ACTIVITY_CATEGORIES.map((cat) => (
                                            <option key={cat} value={cat}>{cat}</option>
                                        ))}
                                    </select>
                                </label>

                                <label>
                                    Ban phụ trách
                                    <select
                                        name="organizerDepartment"
                                        value={form.organizerDepartment}
                                        onChange={handleChange}
                                    >
                                        <option value="">Toàn CLB / Chung</option>
                                        {departments.map((dept) => (
                                            <option key={dept._id} value={dept._id}>{dept.name}</option>
                                        ))}
                                    </select>
                                </label>
                            </div>

                            <div className="activity-form-row">
                                <label>
                                    Điểm rèn luyện
                                    <input
                                        type="number"
                                        name="points"
                                        min="0"
                                        value={form.points}
                                        onChange={handleChange}
                                    />
                                </label>

                                <label>
                                    Số lượng tối đa (0 = Không giới hạn)
                                    <input
                                        type="number"
                                        name="maxParticipants"
                                        min="0"
                                        value={form.maxParticipants}
                                        onChange={handleChange}
                                    />
                                </label>
                            </div>

                            {editingId && (
                                <label>
                                    Trạng thái hoạt động
                                    <select name="status" value={form.status} onChange={handleChange}>
                                        <option value="upcoming">Sắp diễn ra</option>
                                        <option value="ongoing">Đang diễn ra</option>
                                        <option value="completed">Đã kết thúc</option>
                                        <option value="cancelled">Đã hủy</option>
                                    </select>
                                </label>
                            )}

                            <div className="activity-form-row">
                                <label>
                                    Thời gian bắt đầu <span>*</span>
                                    <input
                                        type="datetime-local"
                                        name="startTime"
                                        value={form.startTime}
                                        onChange={handleChange}
                                        required
                                    />
                                </label>

                                <label>
                                    Thời gian kết thúc <span>*</span>
                                    <input
                                        type="datetime-local"
                                        name="endTime"
                                        value={form.endTime}
                                        onChange={handleChange}
                                        required
                                    />
                                </label>
                            </div>

                            <label>
                                Mô tả hoạt động
                                <textarea
                                    name="description"
                                    value={form.description}
                                    onChange={handleChange}
                                    rows="4"
                                    placeholder="Nhập nội dung, mục tiêu và thông tin hoạt động..."
                                />
                            </label>

                            <div className="activity-modal-actions">
                                <button type="button" className="activity-cancel-btn" onClick={closeForm}>
                                    Hủy
                                </button>
                                <button type="submit" className="activity-primary-btn" disabled={saving}>
                                    <Save size={17} />
                                    {saving ? 'Đang lưu...' : editingId ? 'Lưu thay đổi' : 'Tạo hoạt động'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="activity-list-header">
                <h2>Danh sách hoạt động</h2>
                <span>{filteredActivities.length} hoạt động</span>
            </div>

            {loading ? (
                <div className="activity-empty">
                    <RefreshCw className="activity-loading-icon" size={28} />
                    <p>Đang tải danh sách hoạt động...</p>
                </div>
            ) : filteredActivities.length === 0 ? (
                <div className="activity-empty">
                    <CalendarDays size={42} />
                    <h3>{search ? 'Không tìm thấy hoạt động' : 'Chưa có hoạt động nào'}</h3>
                    <p>{search ? 'Thử thay đổi từ khóa tìm kiếm.' : 'Hãy tạo hoạt động đầu tiên cho câu lạc bộ.'}</p>
                    {!search && (
                        <button className="activity-primary-btn" onClick={openCreateForm}>
                            <Plus size={18} /> Tạo hoạt động
                        </button>
                    )}
                </div>
            ) : (
                <div className="activity-grid">
                    {filteredActivities.map((activity) => {
                        const status = getStatus(activity);

                        return (
                            <article className="activity-card" key={activity._id}>
                                <div className="activity-card-top">
                                    <span className={`activity-status ${status.className}`}>
                                        {status.label}
                                    </span>
                                    <span className="activity-card-date">
                                        <CalendarDays size={15} />
                                        {formatDate(activity.startTime)}
                                    </span>
                                </div>

                                <h3>{activity.title}</h3>
                                <p className="activity-description">
                                    {activity.description || 'Chưa có mô tả cho hoạt động này.'}
                                </p>

                                <div className="activity-meta">
                                    <div>
                                        <MapPin size={17} />
                                        <span>{activity.location || 'Chưa cập nhật địa điểm'}</span>
                                    </div>
                                    <div>
                                        <Clock3 size={17} />
                                        <span>{formatDate(activity.endTime)}</span>
                                    </div>
                                    <div>
                                        <Users size={17} />
                                        <span>
                                            {activity.organizerDepartment?.name || 'Toàn CLB'} •{' '}
                                            {activity.registeredCount ?? 0}
                                            {activity.maxParticipants > 0 ? `/${activity.maxParticipants}` : ''} đăng ký
                                        </span>
                                    </div>
                                    <div>
                                        <Award size={17} />
                                        <span>{activity.points ?? 10} điểm • {activity.category || 'Tình nguyện'}</span>
                                    </div>
                                </div>

                                <div className="activity-card-actions">
                                    <button onClick={() => navigate(`/activities/${activity._id}`)}>
                                        <Eye size={16} /> Chi tiết
                                    </button>
                                    <button onClick={() => navigate(`/attendance?activityId=${activity._id}`)}>
                                        <QrCode size={16} /> Điểm danh QR
                                    </button>
                                    <button onClick={() => openEditForm(activity)}>
                                        <Pencil size={16} /> Chỉnh sửa
                                    </button>
                                    <button className="delete" onClick={() => handleDelete(activity)}>
                                        <Trash2 size={16} /> Xóa
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default ActivityList;

