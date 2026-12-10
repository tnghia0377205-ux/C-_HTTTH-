import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, MapPin, Users, Award, QrCode, CheckCircle2, UserCheck, ClipboardList, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import {
    getActivityDetailAPI,
    getActivityRegistrationsAPI,
    registerActivityAPI,
    cancelActivityRegistrationAPI,
    manualAttendanceAPI,
    selfCheckInAPI
} from '../../services/clubActivityService.js';
import { getTasksByActivityAPI, createTaskAPI, updateTaskAPI, deleteTaskAPI } from '../../services/taskService.js';
import { getMembersAPI } from '../../services/memberService.js';
import { getDepartmentsAPI } from '../../services/departmentService.js';

const TASK_STATUS_META = {
    todo: { label: 'Chờ làm', bg: '#f1f5f9', color: '#475569' },
    in_progress: { label: 'Đang thực hiện', bg: '#eff6ff', color: '#1d4ed8' },
    done: { label: 'Hoàn thành', bg: '#ecfdf5', color: '#059669' }
};

const TASK_PRIORITY_META = {
    low: { label: 'Thấp', bg: '#f1f5f9', color: '#64748b' },
    medium: { label: 'Trung bình', bg: '#fffbeb', color: '#b45309' },
    high: { label: 'Ưu tiên cao', bg: '#fef2f2', color: '#b91c1c' }
};

export default function ActivityDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user, isOrganizer } = useAuth();

    const [activity, setActivity] = useState(null);
    const [registrations, setRegistrations] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [members, setMembers] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [showTaskForm, setShowTaskForm] = useState(false);
    const [taskForm, setTaskForm] = useState({
        title: '',
        description: '',
        assignee: '',
        department: '',
        deadline: '',
        priority: 'medium'
    });
    const [taskSaving, setTaskSaving] = useState(false);
    const [checkCodeInput, setCheckCodeInput] = useState('');
    const [loading, setLoading] = useState(true);
    const [msg, setMsg] = useState('');
    const [err, setErr] = useState('');

    const loadDetail = async () => {
        try {
            setLoading(true);
            const [res, taskRes] = await Promise.all([
                getActivityDetailAPI(id),
                getTasksByActivityAPI(id).catch(() => ({ tasks: [] }))
            ]);
            setActivity(res.activity);
            setTasks(taskRes.tasks || []);

            if (isOrganizer) {
                const [regRes, memRes, depRes] = await Promise.all([
                    getActivityRegistrationsAPI(id),
                    getMembersAPI({ limit: 200, status: 'active' }).catch(() => ({ members: [] })),
                    getDepartmentsAPI().catch(() => ({ departments: [] }))
                ]);
                setRegistrations(regRes.registrations || []);
                setMembers(memRes.members || []);
                setDepartments(depRes.departments || []);
            }
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Không thể tải chi tiết sự kiện.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDetail();
        const onSync = () => loadDetail();
        window.addEventListener('clb:sync', onSync);
        return () => window.removeEventListener('clb:sync', onSync);
    }, [id, isOrganizer]);

    const handleRegisterToggle = async () => {
        setMsg('');
        setErr('');
        try {
            if (activity.isRegistered) {
                const res = await cancelActivityRegistrationAPI(id);
                setMsg(res.message);
            } else {
                const res = await registerActivityAPI(id);
                setMsg(res.message);
            }
            await loadDetail();
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Thao tác đăng ký thất bại.');
        }
    };

    const handleSelfCheckIn = async (e) => {
        e.preventDefault();
        setMsg('');
        setErr('');
        try {
            const res = await selfCheckInAPI(id, checkCodeInput);
            setMsg(res.message);
            setCheckCodeInput('');
            await loadDetail();
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Check-in thất bại.');
        }
    };

    const handleManualAttendance = async (memberId) => {
        setMsg('');
        setErr('');
        try {
            const res = await manualAttendanceAPI(id, memberId, 'Điểm danh thủ công từ chi tiết sự kiện');
            setMsg(res.message);
            await loadDetail();
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Điểm danh thất bại.');
        }
    };

    const handleCreateTask = async (e) => {
        e.preventDefault();
        if (!taskForm.title.trim()) return;
        setMsg('');
        setErr('');
        setTaskSaving(true);
        try {
            const res = await createTaskAPI({
                activityId: id,
                title: taskForm.title,
                description: taskForm.description,
                assignee: taskForm.assignee || null,
                department: taskForm.department || null,
                deadline: taskForm.deadline || null,
                priority: taskForm.priority
            });
            setMsg(res.message || 'Đã giao nhiệm vụ.');
            setTaskForm({ title: '', description: '', assignee: '', department: '', deadline: '', priority: 'medium' });
            setShowTaskForm(false);
            await loadDetail();
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Không thể tạo nhiệm vụ.');
        } finally {
            setTaskSaving(false);
        }
    };

    const handleUpdateTaskStatus = async (taskId, status) => {
        setMsg('');
        setErr('');
        try {
            const res = await updateTaskAPI(taskId, { status });
            setMsg(res.message || 'Đã cập nhật trạng thái nhiệm vụ.');
            setTasks((prev) => prev.map((t) => (t._id === taskId ? (res.task || { ...t, status }) : t)));
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Không thể cập nhật nhiệm vụ.');
        }
    };

    const handleDeleteTask = async (taskId) => {
        setMsg('');
        setErr('');
        try {
            const res = await deleteTaskAPI(taskId);
            setMsg(res.message || 'Đã xóa nhiệm vụ.');
            setTasks((prev) => prev.filter((t) => t._id !== taskId));
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Không thể xóa nhiệm vụ.');
        }
    };

    if (loading) return <div className="dashboard-content"><div className="panel">Đang tải chi tiết sự kiện...</div></div>;
    if (!activity) return <div className="dashboard-content"><div className="panel">{err || 'Không tìm thấy sự kiện.'}</div></div>;

    return (
        <div className="dashboard-content" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <button
                    onClick={() => navigate('/activities')}
                    style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid rgba(15, 23, 42, 0.12)', background: '#fff', display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontWeight: 600 }}
                >
                    <ArrowLeft size={16} /> Quay lại danh sách
                </button>
                {isOrganizer && (
                    <button
                        type="button"
                        onClick={() => navigate(`/attendance?activityId=${id}`)}
                        style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: '#0f62c9', color: '#fff', display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontWeight: 600 }}
                    >
                        <QrCode size={16} /> Quét QR điểm danh
                    </button>
                )}
            </div>

            {msg && <div className="pending-alert success">{msg}</div>}
            {err && <div className="pending-alert error">{err}</div>}

            <section className="panel" style={{ display: 'grid', gridTemplateColumns: isOrganizer ? '2fr 1fr' : '1fr', gap: 20 }}>
                <div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                        <span style={{ padding: '3px 10px', borderRadius: 99, fontSize: 12, fontWeight: 700, background: '#eaf6ff', color: '#087bd4' }}>
                            {activity.category || 'Tình nguyện'}
                        </span>
                        <span style={{ padding: '3px 10px', borderRadius: 99, fontSize: 12, fontWeight: 700, background: '#ecfdf5', color: '#059669' }}>
                            +{activity.points || 5} điểm CTXH
                        </span>
                        {activity.organizerDepartment && (
                            <button
                                type="button"
                                onClick={() => navigate('/departments')}
                                style={{ padding: '3px 10px', borderRadius: 99, fontSize: 12, fontWeight: 700, background: '#f1f5f9', color: '#334155', border: '1px solid rgba(15, 23, 42, 0.08)', cursor: 'pointer' }}
                            >
                                Phụ trách: {activity.organizerDepartment.name}
                            </button>
                        )}
                    </div>
                    <h1 style={{ fontSize: 22, marginBottom: 10 }}>{activity.title}</h1>
                    <p style={{ color: '#475569', lineHeight: 1.6, marginBottom: 14 }}>
                        {activity.description || 'Chưa có mô tả chi tiết cho hoạt động này.'}
                    </p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, fontSize: 14, color: '#334155' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <CalendarDays size={16} color="#087bd4" />
                            <span>{new Date(activity.startTime).toLocaleString('vi-VN')} - {new Date(activity.endTime).toLocaleString('vi-VN')}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <MapPin size={16} color="#087bd4" />
                            <span>{activity.location || 'Chưa cập nhật địa điểm'}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Users size={16} color="#087f8c" />
                            <span>Đã đăng ký: <strong>{activity.registeredCount || 0}</strong> {activity.maxParticipants > 0 ? `/ ${activity.maxParticipants}` : '(Không giới hạn)'}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Award size={16} color="#059669" />
                            <span>Đã điểm danh: <strong>{activity.attendedCount || 0}</strong> lượt</span>
                        </div>
                    </div>

                    {!isOrganizer && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 18 }}>
                            {activity.status === 'upcoming' && (
                                <button
                                    onClick={handleRegisterToggle}
                                    style={{
                                        padding: '10px 18px',
                                        borderRadius: 10,
                                        border: 'none',
                                        background: activity.isRegistered ? '#ef4444' : '#087bd4',
                                        color: '#fff',
                                        fontWeight: 700,
                                        cursor: 'pointer'
                                    }}
                                >
                                    {activity.isRegistered ? 'Hủy đăng ký tham gia' : 'Đăng ký tham gia ngay'}
                                </button>
                            )}
                            {activity.status === 'ongoing' && (
                                <form onSubmit={handleSelfCheckIn} style={{ display: 'flex', gap: 8 }}>
                                    <input
                                        placeholder="Nhập mã Check-in sự kiện..."
                                        value={checkCodeInput}
                                        onChange={(e) => setCheckCodeInput(e.target.value)}
                                        required
                                        style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid #cbd5e1' }}
                                    />
                                    <button type="submit" style={{ padding: '9px 16px', borderRadius: 8, border: 'none', background: '#059669', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                                        Tự Check-in
                                    </button>
                                </form>
                            )}
                        </div>
                    )}
                </div>

                {isOrganizer && activity.checkInQrImage && (
                    <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, textAlign: 'center' }}>
                        <h4 style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 8 }}>
                            <QrCode size={16} color="#087bd4" /> Mã QR Check-in Sự kiện
                        </h4>
                        <img src={activity.checkInQrImage} alt="QR Check-in Sự kiện" style={{ width: 170, height: 170, margin: '0 auto', borderRadius: 8 }} />
                        <div style={{ fontSize: 11, color: '#64748b', marginTop: 8, wordBreak: 'break-all' }}>
                            Mã: <strong>{activity.checkInCode}</strong>
                        </div>
                    </div>
                )}
            </section>

            {isOrganizer && (
                <section className="panel">
                    <h3 style={{ marginBottom: 12 }}>Danh sách đăng ký &amp; Đối chiếu điểm danh ({registrations.length})</h3>
                    {registrations.length === 0 ? (
                        <p style={{ color: '#64748b' }}>Chưa có thành viên nào đăng ký tham gia sự kiện này.</p>
                    ) : (
                        <div className="pending-table-wrap">
                            <table className="pending-table">
                                <thead>
                                    <tr>
                                        <th>Thành viên</th>
                                        <th>Ban / Nhóm</th>
                                        <th>Thời gian ĐK</th>
                                        <th>Trạng thái điểm danh</th>
                                        <th>Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {registrations.map((r) => (
                                        <tr key={r._id}>
                                            <td>
                                                {r.member?._id ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => navigate(`/members/${r.member._id}`)}
                                                        style={{ background: 'none', border: 'none', padding: 0, color: '#0f62c9', fontWeight: 700, cursor: 'pointer', textAlign: 'left' }}
                                                    >
                                                        {r.member?.fullName}
                                                    </button>
                                                ) : (
                                                    <strong>{r.member?.fullName}</strong>
                                                )}
                                                <div style={{ fontSize: 12, color: '#64748b' }}>{r.member?.email} · {r.member?.studentId || '--'}</div>
                                            </td>
                                            <td>{r.member?.department?.name || 'Chưa phân Ban'}</td>
                                            <td>{new Date(r.registeredAt).toLocaleString('vi-VN')}</td>
                                            <td>
                                                {r.attended ? (
                                                    <span style={{ color: '#059669', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                                        <CheckCircle2 size={15} /> Đã điểm danh ({r.checkMethod === 'manual' ? 'Thủ công' : r.checkMethod === 'event_qr' ? 'Tự check-in QR' : 'Quét QR'})
                                                    </span>
                                                ) : (
                                                    <span style={{ color: '#d97706' }}>Chưa điểm danh</span>
                                                )}
                                            </td>
                                            <td>
                                                {!r.attended && (
                                                    <button
                                                        className="btn-approve"
                                                        onClick={() => handleManualAttendance(r.member._id)}
                                                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                                                    >
                                                        <UserCheck size={14} /> Điểm danh bù
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            )}

            <section className="panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                    <div>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
                            <ClipboardList size={18} /> Phân công nhiệm vụ ban tổ chức ({tasks.length})
                        </h3>
                        <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748b' }}>
                            Phân công công việc hậu cần, truyền thông và điều phối nhân sự cho sự kiện.
                        </p>
                    </div>
                    {isOrganizer && (
                        <button
                            type="button"
                            onClick={() => setShowTaskForm((prev) => !prev)}
                            style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: '#0f62c9', color: '#fff', display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontWeight: 600 }}
                        >
                            <Plus size={15} /> {showTaskForm ? 'Đóng biểu mẫu' : 'Giao nhiệm vụ mới'}
                        </button>
                    )}
                </div>

                {isOrganizer && showTaskForm && (
                    <form
                        onSubmit={handleCreateTask}
                        style={{
                            marginBottom: 16,
                            padding: 14,
                            borderRadius: 12,
                            background: '#f8fafc',
                            border: '1px solid rgba(15, 23, 42, 0.08)',
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                            gap: 10
                        }}
                    >
                        <div>
                            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Tên nhiệm vụ *</label>
                            <input
                                type="text"
                                required
                                placeholder="VD: Chuẩn bị âm thanh, standee..."
                                value={taskForm.title}
                                onChange={(e) => setTaskForm((f) => ({ ...f, title: e.target.value }))}
                                style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #cbd5e1' }}
                            />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Người phụ trách</label>
                            <select
                                value={taskForm.assignee}
                                onChange={(e) => setTaskForm((f) => ({ ...f, assignee: e.target.value }))}
                                style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff' }}
                            >
                                <option value="">-- Chưa chỉ định cụ thể --</option>
                                {members.map((m) => (
                                    <option key={m._id} value={m._id}>
                                        {m.fullName} {m.studentId ? `(${m.studentId})` : ''}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Ban thực hiện</label>
                            <select
                                value={taskForm.department}
                                onChange={(e) => setTaskForm((f) => ({ ...f, department: e.target.value }))}
                                style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff' }}
                            >
                                <option value="">-- Dùng chung / Tự do --</option>
                                {departments.map((d) => (
                                    <option key={d._id} value={d._id}>{d.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Mức độ ưu tiên</label>
                            <select
                                value={taskForm.priority}
                                onChange={(e) => setTaskForm((f) => ({ ...f, priority: e.target.value }))}
                                style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff' }}
                            >
                                <option value="low">Thấp</option>
                                <option value="medium">Trung bình</option>
                                <option value="high">Ưu tiên cao</option>
                            </select>
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Hạn hoàn thành</label>
                            <input
                                type="datetime-local"
                                value={taskForm.deadline}
                                onChange={(e) => setTaskForm((f) => ({ ...f, deadline: e.target.value }))}
                                style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #cbd5e1' }}
                            />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Ghi chú chi tiết</label>
                            <input
                                type="text"
                                placeholder="Hướng dẫn hoặc vật dụng kèm theo..."
                                value={taskForm.description}
                                onChange={(e) => setTaskForm((f) => ({ ...f, description: e.target.value }))}
                                style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #cbd5e1' }}
                            />
                        </div>
                        <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                            <button
                                type="submit"
                                disabled={taskSaving}
                                style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: '#059669', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                            >
                                {taskSaving ? 'Đang lưu...' : 'Xác nhận giao nhiệm vụ'}
                            </button>
                        </div>
                    </form>
                )}

                {tasks.length === 0 ? (
                    <p style={{ color: '#64748b', margin: 0 }}>Chưa có nhiệm vụ nào được phân công cho sự kiện này.</p>
                ) : (
                    <div className="table-wrap">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Nhiệm vụ</th>
                                    <th>Phụ trách</th>
                                    <th>Ưu tiên</th>
                                    <th>Hạn chót</th>
                                    <th>Trạng thái</th>
                                    {isOrganizer && <th>Thao tác</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {tasks.map((task) => {
                                    const pMeta = TASK_PRIORITY_META[task.priority] || TASK_PRIORITY_META.medium;
                                    const sMeta = TASK_STATUS_META[task.status] || TASK_STATUS_META.todo;
                                    const currentUserId = String(user?._id || user?.id || '');
                                    const assigneeId = String(task.assignee?._id || task.assignee || '');
                                    const canEditStatus = isOrganizer || (assigneeId && assigneeId === currentUserId);
                                    return (
                                        <tr key={task._id}>
                                            <td>
                                                <div style={{ fontWeight: 700, color: '#0f172a' }}>{task.title}</div>
                                                {task.description && (
                                                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{task.description}</div>
                                                )}
                                            </td>
                                            <td>
                                                <div>{task.assignee?.fullName || 'Chưa phân công'}</div>
                                                {task.department?.name && (
                                                    <div style={{ fontSize: 12, color: '#475569' }}>{task.department.name}</div>
                                                )}
                                            </td>
                                            <td>
                                                <span style={{ padding: '2px 8px', borderRadius: 99, fontSize: 12, fontWeight: 700, background: pMeta.bg, color: pMeta.color }}>
                                                    {pMeta.label}
                                                </span>
                                            </td>
                                            <td>
                                                {task.deadline ? new Date(task.deadline).toLocaleString('vi-VN') : '—'}
                                            </td>
                                            <td>
                                                {canEditStatus ? (
                                                    <select
                                                        value={task.status}
                                                        onChange={(e) => handleUpdateTaskStatus(task._id, e.target.value)}
                                                        style={{ padding: '5px 8px', borderRadius: 8, border: '1px solid #cbd5e1', fontWeight: 700, background: sMeta.bg, color: sMeta.color }}
                                                    >
                                                        <option value="todo">Chờ làm</option>
                                                        <option value="in_progress">Đang thực hiện</option>
                                                        <option value="done">Hoàn thành</option>
                                                    </select>
                                                ) : (
                                                    <span style={{ padding: '3px 9px', borderRadius: 99, fontSize: 12, fontWeight: 700, background: sMeta.bg, color: sMeta.color }}>
                                                        {sMeta.label}
                                                    </span>
                                                )}
                                            </td>
                                            {isOrganizer && (
                                                <td>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteTask(task._id)}
                                                        title="Xóa nhiệm vụ"
                                                        style={{ padding: '6px 9px', borderRadius: 8, border: '1px solid rgba(220, 38, 38, 0.25)', background: '#fef2f2', color: '#dc2626', cursor: 'pointer' }}
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}
