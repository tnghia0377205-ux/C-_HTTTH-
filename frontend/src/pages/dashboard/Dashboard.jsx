import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    PieChart,
    Pie,
    Cell
} from 'recharts';
import {
    Users,
    CalendarDays,
    CheckSquare,
    Award,
    Building2,
    UserPlus,
    Clock,
    Wallet,
    ClipboardList
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { getDashboardAPI } from '../../services/dashboardService.js';
import { getMyTasksAPI, updateTaskAPI } from '../../services/taskService.js';
import StatCard from '../../components/dashboard/StatCard.jsx';

const PIE_COLORS = ['#0f62c9', '#0d7a82', '#10b981', '#d97706', '#3b82f6', '#94a3b8'];

export default function Dashboard() {
    const { user, isAdmin, isOrganizer } = useAuth();
    const navigate = useNavigate();

    const [data, setData] = useState(null);
    const [myTasks, setMyTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const loadDashboard = async () => {
        try {
            const [res, taskRes] = await Promise.all([
                getDashboardAPI(),
                getMyTasksAPI().catch(() => ({ tasks: [] }))
            ]);
            setData(res);
            setMyTasks(taskRes.tasks || []);
            setError('');
        } catch (err) {
            setError(err.response?.data?.message || 'Không thể tải dữ liệu thống kê.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDashboard();
        const onSync = () => loadDashboard();
        window.addEventListener('clb:sync', onSync);
        return () => window.removeEventListener('clb:sync', onSync);
    }, []);

    if (loading) {
        return <div className="dashboard-content"><div className="panel">Đang tải số liệu tổng quan...</div></div>;
    }

    if (error) {
        return <div className="dashboard-content"><div className="panel" style={{ color: '#b91c1c' }}>{error}</div></div>;
    }

    const s = data?.summary || {};
    const my = data?.myStats;

    return (
        <div className="dashboard-content" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <section className="welcome-banner">
                <div>
                    <h1>Xin chào, {user?.fullName || 'thành viên CLB'}</h1>
                    <p>
                        Kết nối yêu thương — Lan tỏa hành động — Cống hiến cộng đồng
                    </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    {isOrganizer ? (
                        <>
                            <button
                                type="button"
                                onClick={() => navigate('/activities')}
                                style={{ padding: '9px 15px', borderRadius: 10, border: 'none', background: '#ffffff', color: '#0b1628', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
                            >
                                Quản lý hoạt động
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate('/attendance')}
                                style={{ padding: '9px 15px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.35)', background: 'rgba(255,255,255,0.1)', color: '#ffffff', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}
                            >
                                Quét QR điểm danh
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                type="button"
                                onClick={() => navigate('/activities')}
                                style={{ padding: '9px 15px', borderRadius: 10, border: 'none', background: '#ffffff', color: '#0b1628', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
                            >
                                Khám phá sự kiện
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate('/my-qr')}
                                style={{ padding: '9px 15px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.35)', background: 'rgba(255,255,255,0.1)', color: '#ffffff', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}
                            >
                                Mã QR của tôi
                            </button>
                        </>
                    )}
                </div>
            </section>

            <section className="stats">
                <StatCard
                    label="Tổng thành viên"
                    value={s.activeMembers ?? 0}
                    sub={`${s.pendingMembers ?? 0} tài khoản chờ duyệt`}
                    icon={Users}
                    onClick={isOrganizer ? () => navigate('/members') : undefined}
                />
                <StatCard
                    label="Ban chuyên môn"
                    value={s.totalDepartments ?? 0}
                    sub={`${s.pendingRecruitments ?? 0} đơn ứng tuyển mới`}
                    icon={Building2}
                    onClick={() => navigate('/departments')}
                />
                <StatCard
                    label="Sự kiện và Hoạt động"
                    value={s.totalActivities ?? 0}
                    sub={`${s.upcomingActivities ?? 0} sắp diễn ra · ${s.ongoingActivities ?? 0} đang diễn ra`}
                    icon={CalendarDays}
                    onClick={() => navigate('/activities')}
                />
                <StatCard
                    label="Điểm danh và Chứng nhận"
                    value={s.totalAttendances ?? 0}
                    sub={`${s.issuedCertificates ?? 0} chứng nhận đã cấp`}
                    icon={Award}
                    onClick={() => navigate('/certificates')}
                />
                {isOrganizer && (
                    <StatCard
                        label="Quỹ CLB hiện tại"
                        value={`${Number(s.fundBalance ?? 0).toLocaleString('vi-VN')} đ`}
                        sub="Quản lý thu chi & sự kiện"
                        icon={Wallet}
                        onClick={() => navigate('/finance')}
                    />
                )}
            </section>

            {my && (
                <section className="panel" style={{ borderLeft: '3px solid #0d7a82' }}>
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                        <Award size={18} strokeWidth={1.75} color="#0d7a82" /> Hành trình tình nguyện của bạn
                    </h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
                        <div
                            role="button"
                            tabIndex={0}
                            onClick={() => navigate('/activities')}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') navigate('/activities'); }}
                            style={{ background: '#f8fafc', padding: 14, borderRadius: 10, border: '1px solid rgba(15, 23, 42, 0.06)', cursor: 'pointer' }}
                        >
                            <div style={{ fontSize: 12.5, color: '#64748b' }}>Đã đăng ký</div>
                            <strong style={{ fontSize: 20, color: '#0f172a' }}>{my.myRegistrations} sự kiện</strong>
                        </div>
                        <div
                            role="button"
                            tabIndex={0}
                            onClick={() => navigate('/my-qr')}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') navigate('/my-qr'); }}
                            style={{ background: '#f8fafc', padding: 14, borderRadius: 10, border: '1px solid rgba(15, 23, 42, 0.06)', cursor: 'pointer' }}
                        >
                            <div style={{ fontSize: 12.5, color: '#64748b' }}>Đã điểm danh</div>
                            <strong style={{ fontSize: 20, color: '#0f172a' }}>{my.myAttendances} buổi</strong>
                        </div>
                        <div style={{ background: '#f8fafc', padding: 14, borderRadius: 10, border: '1px solid rgba(15, 23, 42, 0.06)' }}>
                            <div style={{ fontSize: 12.5, color: '#64748b' }}>Điểm tích lũy CTXH</div>
                            <strong style={{ fontSize: 20, color: '#0f62c9' }}>{my.myPoints} điểm</strong>
                        </div>
                        <div
                            role="button"
                            tabIndex={0}
                            onClick={() => navigate('/certificates')}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') navigate('/certificates'); }}
                            style={{ background: '#f8fafc', padding: 14, borderRadius: 10, border: '1px solid rgba(15, 23, 42, 0.06)', cursor: 'pointer' }}
                        >
                            <div style={{ fontSize: 12.5, color: '#64748b' }}>Tỷ lệ xét chứng nhận</div>
                            <strong style={{ fontSize: 20, color: my.myEligible ? '#15803d' : '#b45309' }}>
                                {my.myParticipationRate}% {my.certificateCode ? '(Đã cấp)' : my.myEligible ? '(Đủ điều kiện)' : ''}
                            </strong>
                        </div>
                    </div>
                </section>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
                <section className="panel">
                    <h3 style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <CheckSquare size={18} strokeWidth={1.75} color="#0f62c9" /> Lượt tham gia 6 tháng gần đây
                    </h3>
                    <div style={{ width: '100%', height: 250 }}>
                        <ResponsiveContainer>
                            <BarChart data={data?.charts?.attendanceChart || []}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} />
                                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                                <Tooltip />
                                <Bar dataKey="attendances" name="Lượt điểm danh" fill="#0f62c9" radius={[6, 6, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </section>

                <section className="panel">
                    <h3 style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Building2 size={18} strokeWidth={1.75} color="#0d7a82" /> Phân bổ thành viên theo Ban
                    </h3>
                    {(data?.charts?.membersByDepartment || []).length === 0 ? (
                        <p style={{ color: '#64748b', fontSize: 14 }}>
                            Chưa có dữ liệu phân Ban. {isAdmin ? 'Hãy tạo Ban trong mục Ban chuyên môn.' : ''}
                        </p>
                    ) : (
                        <div style={{ width: '100%', height: 250 }}>
                            <ResponsiveContainer>
                                <PieChart>
                                    <Pie
                                        data={data.charts.membersByDepartment}
                                        dataKey="count"
                                        nameKey="name"
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={82}
                                        label={({ name, count }) => `${name}: ${count}`}
                                    >
                                        {data.charts.membersByDepartment.map((entry, idx) => (
                                            <Cell key={entry.code || idx} fill={entry.color || PIE_COLORS[idx % PIE_COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </section>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
                <section className="panel">
                    <h3 style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Clock size={18} strokeWidth={1.75} color="#0f62c9" /> Sự kiện sắp tới và đang diễn ra
                    </h3>
                    {(data?.upcomingEvents || []).length === 0 ? (
                        <p style={{ color: '#64748b', fontSize: 14 }}>Chưa có sự kiện nào sắp diễn ra.</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {data.upcomingEvents.map((ev) => (
                                <div
                                    key={ev._id}
                                    onClick={() => navigate(`/activities/${ev._id}`)}
                                    style={{
                                        padding: 12,
                                        borderRadius: 10,
                                        border: '1px solid rgba(15, 23, 42, 0.08)',
                                        cursor: 'pointer',
                                        background: '#f8fafc'
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                                        <strong>{ev.title}</strong>
                                        <span style={{ fontSize: 12, color: '#0f62c9', fontWeight: 700, whiteSpace: 'nowrap' }}>
                                            +{ev.points || 5} điểm
                                        </span>
                                    </div>
                                    <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 4 }}>
                                        {new Date(ev.startTime).toLocaleString('vi-VN')} — {ev.location || 'Chưa cập nhật địa điểm'}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="panel">
                    <h3 style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <UserPlus size={18} strokeWidth={1.75} color="#0d7a82" /> Tình nguyện viên tích cực nhất
                    </h3>
                    {(data?.topMembers || []).length === 0 ? (
                        <p style={{ color: '#64748b', fontSize: 14 }}>Chưa có lượt điểm danh nào được ghi nhận.</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {data.topMembers.map((m, idx) => (
                                <div
                                    key={m._id}
                                    onClick={isOrganizer ? () => navigate(`/members/${m._id}`) : undefined}
                                    style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        padding: '10px 12px',
                                        borderRadius: 10,
                                        background: '#f8fafc',
                                        border: '1px solid rgba(15, 23, 42, 0.08)',
                                        cursor: isOrganizer ? 'pointer' : 'default'
                                    }}
                                >
                                    <div>
                                        <strong>#{idx + 1} {m.fullName}</strong>
                                        <div style={{ fontSize: 12, color: '#64748b' }}>{m.clubPosition || 'Thành viên'}</div>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                        <strong style={{ color: '#0f62c9' }}>{m.attendedCount} buổi</strong>
                                        <div style={{ fontSize: 12, color: '#15803d', fontWeight: 600 }}>{m.points || 0} điểm</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="panel">
                    <h3 style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <ClipboardList size={18} strokeWidth={1.75} color="#0f62c9" /> Nhiệm vụ được giao ({myTasks.filter((t) => t.status !== 'done').length} đang mở)
                    </h3>
                    {myTasks.length === 0 ? (
                        <p style={{ color: '#64748b', fontSize: 14 }}>Bạn chưa có nhiệm vụ tổ chức sự kiện nào được phân công.</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {myTasks.slice(0, 6).map((task) => (
                                <div
                                    key={task._id}
                                    style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        gap: 10,
                                        padding: '10px 12px',
                                        borderRadius: 10,
                                        background: '#f8fafc',
                                        border: '1px solid rgba(15, 23, 42, 0.08)'
                                    }}
                                >
                                    <div
                                        style={{ minWidth: 0, cursor: task.activity?._id ? 'pointer' : 'default' }}
                                        onClick={() => task.activity?._id && navigate(`/activities/${task.activity._id}`)}
                                    >
                                        <strong style={{ display: 'block', color: '#0f172a' }}>{task.title}</strong>
                                        <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                                            {task.activity?.title || 'Hoạt động CLB'}
                                            {task.deadline ? ` • Hạn: ${new Date(task.deadline).toLocaleDateString('vi-VN')}` : ''}
                                        </div>
                                    </div>
                                    <select
                                        value={task.status}
                                        onChange={async (e) => {
                                            const nextStatus = e.target.value;
                                            try {
                                                await updateTaskAPI(task._id, { status: nextStatus });
                                                setMyTasks((prev) => prev.map((t) => (t._id === task._id ? { ...t, status: nextStatus } : t)));
                                            } catch {
                                                // ignore transient error
                                            }
                                        }}
                                        style={{
                                            padding: '5px 8px',
                                            borderRadius: 8,
                                            border: '1px solid #cbd5e1',
                                            fontSize: 12,
                                            fontWeight: 700,
                                            background: task.status === 'done' ? '#ecfdf5' : task.status === 'in_progress' ? '#eff6ff' : '#fff',
                                            color: task.status === 'done' ? '#059669' : task.status === 'in_progress' ? '#1d4ed8' : '#475569'
                                        }}
                                    >
                                        <option value="todo">Chờ làm</option>
                                        <option value="in_progress">Đang làm</option>
                                        <option value="done">Hoàn thành</option>
                                    </select>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}
