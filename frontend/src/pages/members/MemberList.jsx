import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import {
    Search, Plus, Pencil, Trash2, RefreshCw, Users,
    Eye, Lock, Unlock, CalendarDays, UserCheck,
    Clock, UserX, Filter, ChevronLeft, ChevronRight, Download
} from 'lucide-react';

import {
    getMembersAPI,
    deleteMemberAPI,
    lockMemberAPI,
    unlockMemberAPI
} from '../../services/memberService.js';
import { getDepartmentsAPI } from '../../services/departmentService.js';
import { useAuth } from '../../contexts/AuthContext.jsx';

import './MemberManagement.css';

const PAGE_SIZE = 8;

export default function MemberList() {
    const navigate = useNavigate();
    const { user: currentUser, isAdmin } = useAuth();

    const [members, setMembers] = useState([]);
    const [allMembers, setAllMembers] = useState([]);
    const [keyword, setKeyword] = useState('');
    const [debouncedKeyword, setDebouncedKeyword] = useState('');
    const [status, setStatus] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [departments, setDepartments] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');
    const [processingId, setProcessingId] = useState('');

    // Tri hoan tìm kiếm de tranh goi API lien tuc
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedKeyword(keyword.trim());
        }, 400);

        return () => clearTimeout(timer);
    }, [keyword]);

    const loadMembers = async () => {
        try {
            setLoading(true);
            setError('');

            const data = await getMembersAPI({
                keyword: debouncedKeyword,
                status,
                department: departmentFilter
            });

            setMembers(data.members || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Không thể tải danh sách thành viên.'
            );
        } finally {
            setLoading(false);
        }
    };

    const loadStats = async () => {
        try {
            const [memberRes, deptRes] = await Promise.all([
                getMembersAPI(),
                getDepartmentsAPI()
            ]);
            setAllMembers(memberRes.members || []);
            setDepartments(deptRes.departments || deptRes.data || []);
        } catch (err) {
            console.error('Không thể tải thống kê:', err);
        }
    };

    useEffect(() => {
        setCurrentPage(1);
        loadMembers();
    }, [debouncedKeyword, status, departmentFilter]);

    useEffect(() => {
        loadStats();
        const onSync = () => {
            loadStats();
            loadMembers();
        };
        window.addEventListener('clb:sync', onSync);
        return () => window.removeEventListener('clb:sync', onSync);
    }, []);

    const refreshAll = async () => {
        setRefreshing(true);
        await Promise.all([loadMembers(), loadStats()]);
        setRefreshing(false);
    };

    const handleDelete = async (member) => {
        const confirmed = window.confirm(
            `Bạn có chắc chắn muốn xóa thành viên ${member.fullName}?`
        );

        if (!confirmed) return;

        try {
            setProcessingId(member._id);
            await deleteMemberAPI(member._id);
            alert('Xóa thành viên thành công!');
            await refreshAll();
        } catch (err) {
            alert(err.response?.data?.message || 'Không thể xóa thành viên.');
        } finally {
            setProcessingId('');
        }
    };

    const handleLock = async (member) => {
        if (!window.confirm(`Bạn muốn khóa tài khoản ${member.fullName}?`)) return;

        try {
            setProcessingId(member._id);
            await lockMemberAPI(member._id);
            alert('Đã khóa tài khoản thành công!');
            await refreshAll();
        } catch (err) {
            alert(err.response?.data?.message || 'Không thể khóa tài khoản.');
        } finally {
            setProcessingId('');
        }
    };

    const handleUnlock = async (member) => {
        if (!window.confirm(`Bạn muốn mở khóa tài khoản ${member.fullName}?`)) return;

        try {
            setProcessingId(member._id);
            await unlockMemberAPI(member._id);
            alert('Đã mở khóa tài khoản thành công!');
            await refreshAll();
        } catch (err) {
            alert(err.response?.data?.message || 'Không thể mở khóa tài khoản.');
        } finally {
            setProcessingId('');
        }
    };

    const stats = [
        {
            label: 'Tổng thành viên',
            value: allMembers.length,
            icon: Users,
            color: 'blue',
            detail: 'Tất cả tài khoản thành viên'
        },
        {
            label: 'Đang hoạt động',
            value: allMembers.filter(m => m.status === 'active').length,
            icon: UserCheck,
            color: 'green',
            detail: 'Có thể đăng nhập'
        },
        {
            label: 'Chờ duyệt',
            value: allMembers.filter(m => m.status === 'pending').length,
            icon: Clock,
            color: 'orange',
            detail: 'Đang chờ Ban Chủ nhiệm'
        },
        {
            label: 'Đã khóa',
            value: allMembers.filter(m => m.status === 'locked').length,
            icon: UserX,
            color: 'red',
            detail: 'Tài khoản tạm khóa'
        }
    ];

    const statusInfo = {
        active: { label: 'Đang hoạt động', className: 'active' },
        pending: { label: 'Chờ duyệt', className: 'pending' },
        locked: { label: 'Đã khóa', className: 'locked' }
    };

    const totalPages = Math.max(1, Math.ceil(members.length / PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const startIndex = (safePage - 1) * PAGE_SIZE;
    const displayedMembers = members.slice(startIndex, startIndex + PAGE_SIZE);

    const handleExportMembers = () => {
        if (!members.length) return;
        const rows = members.map((m, idx) => ({
            STT: idx + 1,
            'Họ và tên': m.fullName || '',
            'Mã sinh viên': m.studentId || '',
            Email: m.email || '',
            'Số điện thoại': m.phone || '',
            Ban: m.department?.name || 'Chưa phân Ban',
            'Chức vụ': m.clubPosition || (m.role === 'admin' ? 'Ban Chủ nhiệm' : m.role === 'board_leader' ? 'Trưởng ban' : 'Thành viên'),
            'Điểm CTXH': m.points ?? 0,
            'Trạng thái': statusMap[m.status]?.label || m.status || ''
        }));
        const ws = XLSX.utils.json_to_sheet(rows);
        ws['!cols'] = [
            { wch: 6 }, { wch: 24 }, { wch: 15 }, { wch: 28 },
            { wch: 15 }, { wch: 22 }, { wch: 18 }, { wch: 12 }, { wch: 18 }
        ];
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Thành viên');
        XLSX.writeFile(wb, `Danh_sach_thanh_vien_${new Date().toISOString().slice(0, 10)}.xlsx`);
    };

    return (
        <div className="mm-page">
            <div className="mm-stats">
                {stats.map((item) => {
                    const Icon = item.icon;

                    return (
                        <div className="mm-stat-card" key={item.label}>
                            <div className={`mm-stat-icon ${item.color}`}>
                                <Icon size={22} />
                            </div>
                            <div className="mm-stat-info">
                                <span>{item.label}</span>
                                <strong>{item.value}</strong>
                                <small>{item.detail}</small>
                            </div>
                        </div>
                    );
                })}
            </div>

            <section className="mm-content-card">
                <div className="mm-content-heading">
                    <div>
                        <h2>Danh sách thành viên</h2>
                        <p>{members.length} kết quả phù hợp</p>
                    </div>

                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                        <button
                            type="button"
                            onClick={handleExportMembers}
                            disabled={members.length === 0}
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 7,
                                padding: '10px 14px',
                                borderRadius: 10,
                                border: '1px solid #cbd5e1',
                                background: '#ffffff',
                                color: '#0f172a',
                                fontWeight: 700,
                                fontSize: 13.5,
                                cursor: members.length === 0 ? 'not-allowed' : 'pointer',
                                opacity: members.length === 0 ? 0.5 : 1
                            }}
                        >
                            <Download size={16} />
                            Xuất Excel
                        </button>

                        {isAdmin && (
                            <button
                                className="mm-add-button"
                                onClick={() => navigate('/members/create')}
                            >
                                <Plus size={18} />
                                Thêm thành viên
                            </button>
                        )}
                    </div>
                </div>

                <div className="mm-toolbar">
                    <div className="mm-search">
                        <Search size={19} />
                        <input
                            type="text"
                            placeholder="Tìm theo họ tên hoặc email..."
                            value={keyword}
                            onChange={(e) => setKeyword(e.target.value)}
                        />
                    </div>

                    <div className="mm-filter">
                        <Filter size={17} />
                        <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                        >
                            <option value="">Tất cả trạng thái</option>
                            <option value="active">Đang hoạt động</option>
                            <option value="pending">Chờ duyệt</option>
                            <option value="locked">Đã khóa</option>
                        </select>
                    </div>

                    <div className="mm-filter">
                        <Users size={17} />
                        <select
                            value={departmentFilter}
                            onChange={(e) => setDepartmentFilter(e.target.value)}
                        >
                            <option value="">Tất cả các Ban</option>
                            {departments.map((dept) => (
                                <option key={dept._id} value={dept._id}>
                                    {dept.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        className="mm-refresh"
                        onClick={refreshAll}
                        disabled={refreshing}
                        title="Làm mới dữ liệu"
                    >
                        <RefreshCw
                            size={18}
                            className={refreshing ? 'mm-spinner' : ''}
                        />
                    </button>
                </div>

                {error && <div className="mm-error">{error}</div>}

                {loading ? (
                    <div className="mm-empty">
                        <RefreshCw className="mm-spinner" size={28} />
                        <p>Đang tải danh sách thành viên...</p>
                    </div>
                ) : members.length === 0 ? (
                    <div className="mm-empty">
                        <Users size={42} />
                        <h3>Chưa tìm thấy thành viên</h3>
                        <p>Hãy thử thay đổi từ khóa hoặc bộ lọc trạng thái.</p>
                    </div>
                ) : (
                    <>
                        <div className="mm-table-wrap">
                            <table className="mm-table">
                                <thead>
                                    <tr>
                                        <th>THÀNH VIÊN</th>
                                        <th>BAN / CHỨC VỤ</th>
                                        <th>EMAIL</th>
                                        <th>ĐIỂM / NGÀY THAM GIA</th>
                                        <th>TRẠNG THÁI</th>
                                        <th className="mm-action-heading">THAO TÁC</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {displayedMembers.map((member) => {
                                        const info = statusInfo[member.status] || {
                                            label: member.status || 'Không rõ',
                                            className: ''
                                        };

                                        const busy = processingId === member._id;

                                        return (
                                            <tr key={member._id}>
                                                <td>
                                                    <div
                                                        className="mm-member"
                                                        style={{ cursor: 'pointer' }}
                                                        onClick={() => navigate(`/members/${member._id}`)}
                                                    >
                                                        <div className="mm-avatar">
                                                            {member.fullName?.charAt(0)?.toUpperCase() || 'M'}
                                                        </div>
                                                        <div className="mm-member-name">
                                                            <strong>{member.fullName}</strong>
                                                            <span>
                                                                {member.studentId ? `MSSV: ${member.studentId}` : (member.role === 'admin' ? 'Ban Chủ nhiệm / Admin' : 'Thành viên CLB')}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td>
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start' }}>
                                                        {member.department ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => navigate('/departments')}
                                                                style={{
                                                                    background: `${member.department.color || '#0284c7'}18`,
                                                                    color: member.department.color || '#0284c7',
                                                                    border: `1px solid ${member.department.color || '#0284c7'}40`,
                                                                    borderRadius: '999px',
                                                                    padding: '2px 10px',
                                                                    fontSize: '12px',
                                                                    fontWeight: 600,
                                                                    cursor: 'pointer'
                                                                }}
                                                            >
                                                                {member.department.name}
                                                            </button>
                                                        ) : (
                                                            <span style={{ fontSize: '12px', color: '#94a3b8' }}>Chưa phân Ban</span>
                                                        )}
                                                        <span style={{ fontSize: '12px', color: '#475569' }}>
                                                            {member.clubPosition || (member.role === 'admin' ? 'Quản trị viên' : 'Thành viên')}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td className="mm-email">{member.email}</td>

                                                <td>
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                                        <span style={{ fontSize: '13px', fontWeight: 600, color: '#0f766e' }}>
                                                            {member.points ?? 0} điểm rèn luyện
                                                        </span>
                                                        <span className="mm-date">
                                                            <CalendarDays size={14} />
                                                            {member.createdAt
                                                                ? new Date(member.createdAt).toLocaleDateString('vi-VN')
                                                                : '--'}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td>
                                                    <span className={`mm-status ${info.className}`}>
                                                        <span className="mm-status-dot"></span>
                                                        {info.label}
                                                    </span>
                                                </td>

                                                <td>
                                                    <div className="mm-actions">
                                                        <button
                                                            className="view"
                                                            title="Xem chi tiết"
                                                            disabled={busy}
                                                            onClick={() => navigate(`/members/${member._id}`)}
                                                        >
                                                            <Eye size={17} />
                                                        </button>

                                                        {isAdmin && (
                                                            <>
                                                                <button
                                                                    className="edit"
                                                                    title="Chỉnh sửa"
                                                                    disabled={busy}
                                                                    onClick={() => navigate(`/members/edit/${member._id}`)}
                                                                >
                                                                    <Pencil size={17} />
                                                                </button>

                                                                {String(member._id) !== String(currentUser?.id || currentUser?._id) && (
                                                                    <>
                                                                        {member.status === 'active' && (
                                                                            <button
                                                                                className="lock"
                                                                                title="Khóa tài khoản"
                                                                                disabled={busy}
                                                                                onClick={() => handleLock(member)}
                                                                            >
                                                                                <Lock size={17} />
                                                                            </button>
                                                                        )}

                                                                        {member.status === 'locked' && (
                                                                            <button
                                                                                className="unlock"
                                                                                title="Mở khóa tài khoản"
                                                                                disabled={busy}
                                                                                onClick={() => handleUnlock(member)}
                                                                            >
                                                                                <Unlock size={17} />
                                                                            </button>
                                                                        )}

                                                                        <button
                                                                            className="delete"
                                                                            title="Xóa thành viên"
                                                                            disabled={busy}
                                                                            onClick={() => handleDelete(member)}
                                                                        >
                                                                            <Trash2 size={17} />
                                                                        </button>
                                                                    </>
                                                                )}
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        <div className="mm-pagination">
                            <span className="mm-pagination-summary">
                                Hiển thị{' '}
                                <strong>
                                    {startIndex + 1}–{Math.min(startIndex + PAGE_SIZE, members.length)}
                                </strong>{' '}
                                trên tổng số <strong>{members.length}</strong> thành viên
                            </span>

                            <div className="mm-page-controls">
                                <button
                                    type="button"
                                    className="mm-page-btn"
                                    disabled={safePage <= 1}
                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                    title="Trang trước"
                                    aria-label="Trang trước"
                                >
                                    <ChevronLeft size={16} />
                                </button>

                                {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                                    .filter((pageNum) =>
                                        pageNum === 1 ||
                                        pageNum === totalPages ||
                                        Math.abs(pageNum - safePage) <= 1
                                    )
                                    .reduce((acc, pageNum, idx, arr) => {
                                        if (idx > 0 && pageNum - arr[idx - 1] > 1) {
                                            acc.push(`ellipsis-${pageNum}`);
                                        }
                                        acc.push(pageNum);
                                        return acc;
                                    }, [])
                                    .map((item) =>
                                        typeof item === 'string' ? (
                                            <span key={item} className="mm-page-ellipsis">...</span>
                                        ) : (
                                            <button
                                                key={item}
                                                type="button"
                                                className={`mm-page-num ${item === safePage ? 'active' : ''}`}
                                                onClick={() => setCurrentPage(item)}
                                            >
                                                {item}
                                            </button>
                                        )
                                    )}

                                <button
                                    type="button"
                                    className="mm-page-btn"
                                    disabled={safePage >= totalPages}
                                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                    title="Trang sau"
                                    aria-label="Trang sau"
                                >
                                    <ChevronRight size={16} />
                                </button>

                                <span className="mm-page-indicator">
                                    Trang {safePage} / {totalPages}
                                </span>
                            </div>
                        </div>
                    </>
                )}
            </section>
        </div>
    );
}
