import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Plus, Pencil, Trash2, Users, UserPlus, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import {
    getDepartmentsAPI,
    getDepartmentByIdAPI,
    createDepartmentAPI,
    updateDepartmentAPI,
    deleteDepartmentAPI,
    assignDepartmentMemberAPI
} from '../../services/departmentService.js';
import { getMembersAPI } from '../../services/memberService.js';

const POSITIONS = ['Ban Chủ nhiệm', 'Trưởng ban', 'Phó ban', 'Thành viên chính thức', 'Cộng tác viên'];

export default function DepartmentList() {
    const navigate = useNavigate();
    const { user, isAdmin, isOrganizer } = useAuth();
    const [departments, setDepartments] = useState([]);
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [msg, setMsg] = useState('');
    const [err, setErr] = useState('');

    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({ name: '', code: '', description: '', color: '#087bd4', leader: '', deputyLeader: '' });

    const [selectedDept, setSelectedDept] = useState(null);
    const [deptMembers, setDeptMembers] = useState([]);
    const [assignMemberId, setAssignMemberId] = useState('');
    const [assignPosition, setAssignPosition] = useState('Thành viên chính thức');
    const [assignRole, setAssignRole] = useState('member');

    const loadAll = async () => {
        try {
            setLoading(true);
            const [dRes, mRes] = await Promise.all([
                getDepartmentsAPI(),
                isOrganizer ? getMembersAPI() : Promise.resolve({ members: [] })
            ]);
            setDepartments(dRes.departments || []);
            setMembers(mRes.members || []);
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Không thể tải danh sách Ban / Nhóm.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
        const onSync = () => loadAll();
        window.addEventListener('clb:sync', onSync);
        return () => window.removeEventListener('clb:sync', onSync);
    }, []);

    const openDetail = async (id) => {
        try {
            const res = await getDepartmentByIdAPI(id);
            setSelectedDept(res.department);
            setDeptMembers(res.members || []);
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Không thể tải chi tiết Ban.');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErr('');
        setMsg('');
        try {
            if (editing) {
                await updateDepartmentAPI(editing._id, form);
                setMsg('Cập nhật Ban / Nhóm thành công.');
            } else {
                await createDepartmentAPI(form);
                setMsg('Tạo Ban / Nhóm mới thành công.');
            }
            setShowForm(false);
            setEditing(null);
            setForm({ name: '', code: '', description: '', color: '#087bd4', leader: '', deputyLeader: '' });
            await loadAll();
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Thao tác thất bại.');
        }
    };

    const handleDelete = async (dept) => {
        if (!window.confirm(`Xóa "${dept.name}"? Các thành viên thuộc Ban sẽ chuyển về trạng thái chưa phân Ban.`)) return;
        try {
            await deleteDepartmentAPI(dept._id);
            setMsg(`Đã xóa ${dept.name}.`);
            if (selectedDept?._id === dept._id) setSelectedDept(null);
            await loadAll();
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Không thể xóa Ban.');
        }
    };

    const handleAssign = async (e) => {
        e.preventDefault();
        if (!selectedDept || !assignMemberId) return;
        setErr('');
        setMsg('');
        try {
            const res = await assignDepartmentMemberAPI(selectedDept._id, {
                memberId: assignMemberId,
                clubPosition: assignPosition,
                role: assignPosition === 'Trưởng ban' ? 'board_leader' : assignRole
            });
            setMsg(res.message || 'Điều phối thành viên thành công.');
            setAssignMemberId('');
            await Promise.all([openDetail(selectedDept._id), loadAll()]);
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Không thể phân bổ thành viên.');
        }
    };

    return (
        <div className="dashboard-content" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <section className="panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ fontSize: 14, color: '#475569' }}>
                    Hiện có <strong style={{ color: '#0f172a' }}>{departments.length}</strong> Ban chuyên môn và <strong style={{ color: '#0f172a' }}>{members.length}</strong> thành viên đang hoạt động
                </div>
                {isAdmin && (
                    <button
                        type="button"
                        className="btn-approve"
                        onClick={() => {
                            setEditing(null);
                            setForm({ name: '', code: '', description: '', color: '#0f62c9', leader: '', deputyLeader: '' });
                            setShowForm(true);
                        }}
                    >
                        <Plus size={16} /> Thêm Ban chuyên môn
                    </button>
                )}
            </section>

            {msg && <div className="pending-alert success">{msg}</div>}
            {err && <div className="pending-alert error">{err}</div>}

            {showForm && (
                <form className="panel" onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3>{editing ? 'Chỉnh sửa Ban / Nhóm' : 'Tạo Ban / Nhóm mới'}</h3>
                        <button type="button" onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                            <X size={18} />
                        </button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                        <input
                            placeholder="Tên Ban (VD: Ban Truyền thông)"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            required
                            style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
                        />
                        <input
                            placeholder="Mã Ban (VD: BAN_TT)"
                            value={form.code}
                            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                            required
                            style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
                        />
                        <input
                            type="color"
                            value={form.color}
                            onChange={(e) => setForm({ ...form, color: e.target.value })}
                            title="Màu đại diện"
                            style={{ width: 64, height: 42, borderRadius: 8, border: '1px solid #cbd5e1', padding: 3 }}
                        />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                        <select
                            value={form.leader}
                            onChange={(e) => setForm({ ...form, leader: e.target.value })}
                            style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
                        >
                            <option value="">Chọn Trưởng ban (tự đồng bộ quyền)</option>
                            {members.filter((m) => m.status === 'active').map((m) => (
                                <option key={m._id} value={m._id}>{m.fullName} ({m.email})</option>
                            ))}
                        </select>
                        <select
                            value={form.deputyLeader}
                            onChange={(e) => setForm({ ...form, deputyLeader: e.target.value })}
                            style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
                        >
                            <option value="">Chọn Phó ban (không bắt buộc)</option>
                            {members.filter((m) => m.status === 'active' && m._id !== form.leader).map((m) => (
                                <option key={m._id} value={m._id}>{m.fullName} ({m.email})</option>
                            ))}
                        </select>
                    </div>
                    <textarea
                        rows={2}
                        placeholder="Mô tả chức năng, nhiệm vụ của Ban..."
                        value={form.description}
                        onChange={(e) => setForm({ ...form, description: e.target.value })}
                        style={{ padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
                    />
                    <div style={{ display: 'flex', gap: 10 }}>
                        <button type="submit" style={{ padding: '9px 18px', borderRadius: 8, border: 'none', background: '#087bd4', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                            {editing ? 'Lưu thay đổi' : 'Tạo Ban mới'}
                        </button>
                        <button type="button" onClick={() => setShowForm(false)} style={{ padding: '9px 16px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}>
                            Hủy
                        </button>
                    </div>
                </form>
            )}

            {loading ? (
                <div className="panel">Đang tải danh sách Ban...</div>
            ) : departments.length === 0 ? (
                <div className="panel">Chưa có Ban / Nhóm nào. Hãy tạo Ban đầu tiên!</div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 16 }}>
                    {departments.map((d) => (
                        <div key={d._id} className="panel" style={{ borderTop: `4px solid ${d.color || '#087bd4'}`, display: 'flex', flexDirection: 'column', gap: 10 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                                <div>
                                    <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: '#eaf6ff', color: '#087bd4' }}>
                                        {d.code}
                                    </span>
                                    <h3 style={{ marginTop: 6 }}>{d.name}</h3>
                                </div>
                                <strong style={{ fontSize: 14, color: '#087f8c', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                    <Users size={15} /> {d.memberCount || 0}
                                </strong>
                            </div>
                            <p style={{ fontSize: 13.5, color: '#64748b', minHeight: 36 }}>{d.description || 'Chưa có mô tả chi tiết.'}</p>
                            <div style={{ fontSize: 12.5, color: '#334155' }}>
                                <div>Trưởng ban: <strong>{d.leader?.fullName || 'Chưa gán'}</strong></div>
                                <div>Phó ban: <strong>{d.deputyLeader?.fullName || 'Chưa gán'}</strong></div>
                            </div>
                            <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 8 }}>
                                <button
                                    onClick={() => openDetail(d._id)}
                                    style={{ flex: 1, padding: '8px 10px', borderRadius: 8, border: '1px solid #087bd4', background: '#f0f9ff', color: '#087bd4', fontWeight: 600, cursor: 'pointer' }}
                                >
                                    Thành viên &amp; Điều phối
                                </button>
                                {isAdmin && (
                                    <>
                                        <button
                                            onClick={() => {
                                                setEditing(d);
                                                setForm({
                                                    name: d.name,
                                                    code: d.code,
                                                    description: d.description || '',
                                                    color: d.color || '#087bd4',
                                                    leader: d.leader?._id || '',
                                                    deputyLeader: d.deputyLeader?._id || ''
                                                });
                                                setShowForm(true);
                                            }}
                                            style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
                                            title="Chỉnh sửa"
                                        >
                                            <Pencil size={15} />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(d)}
                                            style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer' }}
                                            title="Xóa Ban"
                                        >
                                            <Trash2 size={15} />
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {selectedDept && (
                <section className="panel" style={{ borderLeft: `4px solid ${selectedDept.color || '#087bd4'}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                        <h3>Danh sách thành viên: {selectedDept.name} ({deptMembers.length})</h3>
                        <button onClick={() => setSelectedDept(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                            <X size={18} />
                        </button>
                    </div>

                    {(isAdmin || (isOrganizer && String(user?.department?._id || user?.department) === String(selectedDept._id))) && (
                        <form onSubmit={handleAssign} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 16, padding: 12, background: '#f8fafc', borderRadius: 10 }}>
                            <select
                                value={assignMemberId}
                                onChange={(e) => setAssignMemberId(e.target.value)}
                                required
                                style={{ flex: 2, minWidth: 200, padding: 9, borderRadius: 8, border: '1px solid #cbd5e1' }}
                            >
                                <option value="">Chọn thành viên để gán vào Ban</option>
                                {members.map((m) => (
                                    <option key={m._id} value={m._id}>
                                        {m.fullName} ({m.email})
                                    </option>
                                ))}
                            </select>
                            <select
                                value={assignPosition}
                                onChange={(e) => setAssignPosition(e.target.value)}
                                style={{ flex: 1, minWidth: 160, padding: 9, borderRadius: 8, border: '1px solid #cbd5e1' }}
                            >
                                {(isAdmin ? POSITIONS : POSITIONS.filter((p) => !['Ban Chủ nhiệm', 'Trưởng ban'].includes(p))).map((p) => (
                                    <option key={p} value={p}>{p}</option>
                                ))}
                            </select>
                            {isAdmin && (
                                <select
                                    value={assignRole}
                                    onChange={(e) => setAssignRole(e.target.value)}
                                    style={{ minWidth: 150, padding: 9, borderRadius: 8, border: '1px solid #cbd5e1' }}
                                >
                                    <option value="member">Quyền Thành viên</option>
                                    <option value="board_leader">Quyền Trưởng ban</option>
                                </select>
                            )}
                            <button type="submit" style={{ padding: '9px 16px', borderRadius: 8, border: 'none', background: '#0d7a82', color: '#fff', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                                <UserPlus size={15} /> Gán vào Ban
                            </button>
                        </form>
                    )}

                    {deptMembers.length === 0 ? (
                        <p style={{ color: '#64748b' }}>Chưa có thành viên nào trong Ban này.</p>
                    ) : (
                        <div className="pending-table-wrap">
                            <table className="pending-table">
                                <thead>
                                    <tr>
                                        <th>Họ tên</th>
                                        <th>Email</th>
                                        <th>Mã SV / Khoa</th>
                                        <th>Chức vụ Ban</th>
                                        <th>Điểm CTXH</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {deptMembers.map((m) => (
                                        <tr key={m._id}>
                                            <td>
                                                {isOrganizer ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => navigate(`/members/${m._id}`)}
                                                        style={{ background: 'none', border: 'none', padding: 0, color: '#0f62c9', fontWeight: 700, cursor: 'pointer', textAlign: 'left' }}
                                                    >
                                                        {m.fullName}
                                                    </button>
                                                ) : (
                                                    <strong>{m.fullName}</strong>
                                                )}
                                            </td>
                                            <td>{m.email}</td>
                                            <td>{m.studentId || '--'} {m.faculty ? `· ${m.faculty}` : ''}</td>
                                            <td>{m.clubPosition}</td>
                                            <td><strong>{m.points || 0}</strong></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            )}
        </div>
    );
}
