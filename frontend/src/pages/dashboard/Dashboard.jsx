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
import { Users, CalendarDays, CheckSquare, Award, Building2, UserPlus, Sparkles, Clock } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { getDashboardAPI } from '../../services/dashboardService.js';
import StatCard from '../../components/dashboard/StatCard.jsx';

const PIE_COLORS = ['#087bd4', '#087f8c', '#10b981', '#f59e0b', '#6366f1', '#94a3b8'];

export default function Dashboard() {
    const { isAdmin, isOrganizer } = useAuth();
    const navigate = useNavigate();

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const load = async () => {
            try {
                setLoading(true);
                const res = await getDashboardAPI();
                setData(res);
            } catch (err) {
                setError(err.response?.data?.message || 'Không thể tải dữ liệu thống kê.');
            } finally {
                setLoading(false);
            }
        };
        load();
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
                    <h1>DẤU CHÂN TÌNH NGUYỆN</h1>
                    <p>
                        Kết nối yêu thương – Lan tỏa hành động – Cống hiến cộng đồng.
                    </p>
                </div>
                <div className="welcome-icon">♥</div>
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
                    label="Ban / Nhóm chuyên môn"
                    value={s.totalDepartments ?? 0}
                    sub={`${s.pendingRecruitments ?? 0} đơn ứng tuyển mới`}
                    icon={Building2}
                    onClick={() => navigate('/departments')}
                />
                <StatCard
                    label="Sự kiện & Hoạt động"
                    value={s.totalActivities ?? 0}
                    sub={`${s.upcomingActivities ?? 0} sắp diễn ra · ${s.ongoingActivities ?? 0} đang diễn ra`}
                    icon={CalendarDays}
                    onClick={() => navigate('/activities')}
                />
                <StatCard
                    label="Lượt điểm danh & Chứng nhận"
                    value={s.totalAttendances ?? 0}
                    sub={`${s.issuedCertificates ?? 0} chứng nhận đã cấp`}
                    icon={Award}
                    onClick={() => navigate('/certificates')}
                />
            </section>

            {my && (
                <section className="panel" style={{ borderLeft: '4px solid #087f8c' }}>
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                        <Sparkles size={18} color="#087f8c" /> Hành trình tình nguyện của bạn
                    </h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
                        <div style={{ background: '#f8fafc', padding: 12, borderRadius: 10 }}>
                            <div style={{ fontSize: 12, color: '#64748b' }}>Đã đăng ký</div>
                            <strong style={{ fontSize: 20 }}>{my.myRegistrations} sự kiện</strong>
                        </div>
                        <div style={{ background: '#f8fafc', padding: 12, borderRadius: 10 }}>
                            <div style={{ fontSize: 12, color: '#64748b' }}>Đã điểm danh</div>
                            <strong style={{ fontSize: 20 }}>{my.myAttendances} buổi</strong>
                        </div>
                        <div style={{ background: '#f8fafc', padding: 12, borderRadius: 10 }}>
                            <div style={{ fontSize: 12, color: '#64748b' }}>Điểm tích lũy CTXH</div>
                            <strong style={{ fontSize: 20, color: '#087bd4' }}>{my.myPoints} điểm</strong>
                        </div>
                        <div style={{ background: '#f8fafc', padding: 12, borderRadius: 10 }}>
                            <div style={{ fontSize: 12, color: '#64748b' }}>Tỷ lệ xét chứng nhận</div>
                            <strong style={{ fontSize: 20, color: my.myEligible ? '#059669' : '#d97706' }}>
                                {my.myParticipationRate}% {my.certificateCode ? '(Đã cấp)' : my.myEligible ? '(Đủ ĐK)' : ''}
                            </strong>
                        </div>
                    </div>
                </section>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
                <section className="panel">
                    <h3 style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <CheckSquare size={18} color="#087bd4" /> Lượt tham gia 6 tháng gần đây
                    </h3>
                    <div style={{ width: '100%', height: 240 }}>
                        <ResponsiveContainer>
                            <BarChart data={data?.charts?.attendanceChart || []}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                                <Tooltip />
                                <Bar dataKey="attendances" name="Lượt điểm danh" fill="#087bd4" radius={[6, 6, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </section>

                <section className="panel">
                    <h3 style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Building2 size={18} color="#087f8c" /> Phân bổ thành viên theo Ban / Nhóm
                    </h3>
                    {(data?.charts?.membersByDepartment || []).length === 0 ? (
                        <p style={{ color: '#64748b', fontSize: 14 }}>Chưa có dữ liệu phân Ban. {isAdmin ? 'Hãy tạo Ban trong mục Quản lý Ban / Nhóm.' : ''}</p>
                    ) : (
                        <div style={{ width: '100%', height: 240 }}>
                            <ResponsiveContainer>
                                <PieChart>
                                    <Pie
                                        data={data.charts.membersByDepartment}
                                        dataKey="count"
                                        nameKey="name"
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={80}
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
                        <Clock size={18} color="#087bd4" /> Sự kiện sắp tới / đang diễn ra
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
                                        border: '1px solid #e2e8f0',
                                        cursor: 'pointer',
                                        background: '#f8fafc'
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                                        <strong>{ev.title}</strong>
                                        <span style={{ fontSize: 12, color: '#087bd4', fontWeight: 700 }}>+{ev.points || 5}đ</span>
                                    </div>
                                    <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 4 }}>
                                        {new Date(ev.startTime).toLocaleString('vi-VN')} · {ev.location || 'Chưa cập nhật địa điểm'}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="panel">
                    <h3 style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <UserPlus size={18} color="#087f8c" /> Tình nguyện viên tích cực nhất
                    </h3>
                    {(data?.topMembers || []).length === 0 ? (
                        <p style={{ color: '#64748b', fontSize: 14 }}>Chưa có lượt điểm danh nào được ghi nhận.</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {data.topMembers.map((m, idx) => (
                                <div
                                    key={m._id}
                                    style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        padding: '10px 12px',
                                        borderRadius: 10,
                                        background: '#f8fafc',
                                        border: '1px solid #e2e8f0'
                                    }}
                                >
                                    <div>
                                        <strong>#{idx + 1} {m.fullName}</strong>
                                        <div style={{ fontSize: 12, color: '#64748b' }}>{m.clubPosition || 'Thành viên'}</div>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                        <strong style={{ color: '#087bd4' }}>{m.attendedCount} buổi</strong>
                                        <div style={{ fontSize: 12, color: '#059669' }}>{m.points || 0} điểm</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}
