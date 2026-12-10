import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import {
    Wallet,
    TrendingUp,
    TrendingDown,
    Plus,
    Pencil,
    Trash2,
    FileSpreadsheet,
    X,
    Search
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import {
    getTransactionsAPI,
    createTransactionAPI,
    updateTransactionAPI,
    deleteTransactionAPI
} from '../../services/financeService.js';
import { getDepartmentsAPI } from '../../services/departmentService.js';
import { getActivitiesAPI } from '../../services/clubActivityService.js';

const CATEGORIES = [
    'Quỹ thành viên',
    'Tài trợ',
    'Tổ chức sự kiện',
    'Hậu cần & Vật tư',
    'Truyền thông',
    'Khác'
];

const emptyForm = {
    type: 'income',
    title: '',
    amount: '',
    category: 'Quỹ thành viên',
    transactionDate: new Date().toISOString().slice(0, 10),
    activity: '',
    department: '',
    note: ''
};

export default function FinanceList() {
    const { isAdmin } = useAuth();
    const navigate = useNavigate();

    const [transactions, setTransactions] = useState([]);
    const [summary, setSummary] = useState({ totalIncome: 0, totalExpense: 0, balance: 0 });
    const [departments, setDepartments] = useState([]);
    const [activities, setActivities] = useState([]);

    const [typeFilter, setTypeFilter] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [keyword, setKeyword] = useState('');

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [msg, setMsg] = useState('');
    const [err, setErr] = useState('');

    const loadAll = async () => {
        try {
            setLoading(true);
            setErr('');
            const [finRes, deptRes, actRes] = await Promise.all([
                getTransactionsAPI({ type: typeFilter, category: categoryFilter, keyword }),
                getDepartmentsAPI().catch(() => ({ departments: [] })),
                getActivitiesAPI().catch(() => ({ activities: [] }))
            ]);
            setTransactions(finRes.transactions || []);
            setSummary(finRes.summary || { totalIncome: 0, totalExpense: 0, balance: 0 });
            setDepartments(deptRes.departments || []);
            setActivities(actRes.activities || []);
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Không thể tải dữ liệu tài chính.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
    }, [typeFilter, categoryFilter]);

    useEffect(() => {
        const onSync = () => loadAll();
        window.addEventListener('clb:sync', onSync);
        return () => window.removeEventListener('clb:sync', onSync);
    }, [typeFilter, categoryFilter, keyword]);

    const formatMoney = (value) => `${Number(value || 0).toLocaleString('vi-VN')} đ`;

    const openCreate = () => {
        setEditing(null);
        setForm({ ...emptyForm, transactionDate: new Date().toISOString().slice(0, 10) });
        setShowForm(true);
    };

    const openEdit = (tx) => {
        setEditing(tx);
        setForm({
            type: tx.type || 'income',
            title: tx.title || '',
            amount: String(tx.amount || ''),
            category: tx.category || 'Khác',
            transactionDate: tx.transactionDate
                ? new Date(tx.transactionDate).toISOString().slice(0, 10)
                : new Date().toISOString().slice(0, 10),
            activity: tx.activity?._id || tx.activity || '',
            department: tx.department?._id || tx.department || '',
            note: tx.note || ''
        });
        setShowForm(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErr('');
        setMsg('');
        try {
            setSaving(true);
            const payload = {
                ...form,
                amount: Number(form.amount),
                activity: form.activity || null,
                department: form.department || null
            };
            if (editing) {
                await updateTransactionAPI(editing._id, payload);
                setMsg('Cập nhật giao dịch thành công.');
            } else {
                await createTransactionAPI(payload);
                setMsg('Ghi nhận giao dịch mới thành công.');
            }
            setShowForm(false);
            setEditing(null);
            await loadAll();
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Không thể lưu giao dịch.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (tx) => {
        if (!window.confirm(`Xóa giao dịch "${tx.title}" (${formatMoney(tx.amount)})?`)) return;
        try {
            setErr('');
            setMsg('');
            await deleteTransactionAPI(tx._id);
            setMsg('Đã xóa giao dịch tài chính.');
            await loadAll();
        } catch (ex) {
            setErr(ex.response?.data?.message || 'Không thể xóa giao dịch.');
        }
    };

    const handleExportExcel = () => {
        if (!transactions.length) {
            setErr('Chưa có giao dịch để xuất Excel.');
            return;
        }
        const rows = transactions.map((tx, idx) => ({
            STT: idx + 1,
            'Ngày giao dịch': tx.transactionDate ? new Date(tx.transactionDate).toLocaleDateString('vi-VN') : '',
            'Loại': tx.type === 'income' ? 'Khoản thu' : 'Khoản chi',
            'Nội dung': tx.title,
            'Danh mục': tx.category,
            'Số tiền (VNĐ)': tx.amount,
            'Ban liên quan': tx.department?.name || 'Chung CLB',
            'Sự kiện liên quan': tx.activity?.title || '--',
            'Ghi chú': tx.note || ''
        }));
        const ws = XLSX.utils.json_to_sheet(rows);
        ws['!cols'] = [
            { wch: 6 },
            { wch: 15 },
            { wch: 12 },
            { wch: 30 },
            { wch: 20 },
            { wch: 16 },
            { wch: 24 },
            { wch: 28 },
            { wch: 24 }
        ];
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'ThuChi_CLB');
        XLSX.writeFile(wb, 'Bao_cao_Tai_chinh_CLB.xlsx');
    };

    const inputStyle = {
        padding: '9px 12px',
        borderRadius: 8,
        border: '1px solid rgba(15, 23, 42, 0.14)',
        background: '#fff',
        fontSize: 14
    };

    return (
        <div className="dashboard-content" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
                <div className="stat-card">
                    <span>Tổng thu quỹ</span>
                    <h2 style={{ color: '#047857' }}>{formatMoney(summary.totalIncome)}</h2>
                    <p style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <TrendingUp size={14} color="#047857" /> Nguồn thu quỹ và tài trợ
                    </p>
                </div>
                <div className="stat-card">
                    <span>Tổng chi hoạt động</span>
                    <h2 style={{ color: '#dc2626' }}>{formatMoney(summary.totalExpense)}</h2>
                    <p style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <TrendingDown size={14} color="#dc2626" /> Chi phí tổ chức và hậu cần
                    </p>
                </div>
                <div className="stat-card">
                    <span>Số dư quỹ hiện tại</span>
                    <h2 style={{ color: summary.balance >= 0 ? '#0f62c9' : '#dc2626' }}>
                        {formatMoney(summary.balance)}
                    </h2>
                    <p style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <Wallet size={14} color="#0f62c9" /> Quỹ khả dụng toàn CLB
                    </p>
                </div>
            </div>

            {msg && <div className="pending-alert success">{msg}</div>}
            {err && <div className="pending-alert error">{err}</div>}

            <section className="panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', flex: 1 }}>
                    <input
                        placeholder="Tìm nội dung thu chi"
                        value={keyword}
                        onChange={(e) => setKeyword(e.target.value)}
                        style={{ ...inputStyle, minWidth: 200 }}
                    />
                    <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} style={inputStyle}>
                        <option value="">Tất cả Thu / Chi</option>
                        <option value="income">Khoản thu</option>
                        <option value="expense">Khoản chi</option>
                    </select>
                    <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} style={inputStyle}>
                        <option value="">Tất cả danh mục</option>
                        {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <button type="button" className="btn-refresh" onClick={loadAll}>
                        <Search size={15} /> Lọc
                    </button>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="btn-refresh" onClick={handleExportExcel}>
                        <FileSpreadsheet size={15} /> Xuất Excel
                    </button>
                    {isAdmin && (
                        <button type="button" className="btn-approve" onClick={openCreate}>
                            <Plus size={15} /> Ghi nhận giao dịch
                        </button>
                    )}
                </div>
            </section>

            {showForm && isAdmin && (
                <form className="panel" onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ margin: 0 }}>{editing ? 'Cập nhật giao dịch' : 'Ghi nhận khoản Thu / Chi mới'}</h3>
                        <button type="button" onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                            <X size={18} />
                        </button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                        <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} style={inputStyle}>
                            <option value="income">Khoản thu (+)</option>
                            <option value="expense">Khoản chi (-)</option>
                        </select>
                        <input
                            placeholder="Nội dung giao dịch"
                            value={form.title}
                            onChange={(e) => setForm({ ...form, title: e.target.value })}
                            required
                            style={inputStyle}
                        />
                        <input
                            type="number"
                            min="1"
                            placeholder="Số tiền (VNĐ)"
                            value={form.amount}
                            onChange={(e) => setForm({ ...form, amount: e.target.value })}
                            required
                            style={inputStyle}
                        />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                        <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} style={inputStyle}>
                            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <input
                            type="date"
                            value={form.transactionDate}
                            onChange={(e) => setForm({ ...form, transactionDate: e.target.value })}
                            style={inputStyle}
                        />
                        <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} style={inputStyle}>
                            <option value="">Chung toàn CLB</option>
                            {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                        </select>
                        <select value={form.activity} onChange={(e) => setForm({ ...form, activity: e.target.value })} style={inputStyle}>
                            <option value="">Không gắn sự kiện</option>
                            {activities.map((a) => <option key={a._id} value={a._id}>{a.title}</option>)}
                        </select>
                    </div>
                    <input
                        placeholder="Ghi chú thêm (số chứng từ, người nhận / người nộp)"
                        value={form.note}
                        onChange={(e) => setForm({ ...form, note: e.target.value })}
                        style={inputStyle}
                    />
                    <div style={{ display: 'flex', gap: 10 }}>
                        <button type="submit" className="btn-approve" disabled={saving}>
                            {saving ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Lưu giao dịch'}
                        </button>
                        <button type="button" className="btn-refresh" onClick={() => setShowForm(false)}>
                            Hủy
                        </button>
                    </div>
                </form>
            )}

            {loading ? (
                <div className="panel">Đang tải sổ quỹ...</div>
            ) : transactions.length === 0 ? (
                <div className="panel" style={{ color: '#64748b' }}>Chưa có giao dịch tài chính nào phù hợp.</div>
            ) : (
                <div className="pending-table-wrap">
                    <table className="pending-table">
                        <thead>
                            <tr>
                                <th>Ngày</th>
                                <th>Nội dung / Danh mục</th>
                                <th>Ban / Sự kiện</th>
                                <th>Số tiền</th>
                                <th>Người ghi nhận</th>
                                {isAdmin && <th>Thao tác</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {transactions.map((tx) => (
                                <tr key={tx._id}>
                                    <td style={{ whiteSpace: 'nowrap', fontSize: 13 }}>
                                        {tx.transactionDate ? new Date(tx.transactionDate).toLocaleDateString('vi-VN') : '--'}
                                    </td>
                                    <td>
                                        <strong>{tx.title}</strong>
                                        <div style={{ fontSize: 12, color: '#64748b' }}>
                                            {tx.category}{tx.note ? ` · ${tx.note}` : ''}
                                        </div>
                                    </td>
                                    <td style={{ fontSize: 13 }}>
                                        <div>{tx.department?.name || 'Chung CLB'}</div>
                                        {tx.activity?._id && (
                                            <button
                                                type="button"
                                                onClick={() => navigate(`/activities/${tx.activity._id}`)}
                                                style={{ background: 'none', border: 'none', padding: 0, fontSize: 12, color: '#0f62c9', fontWeight: 600, cursor: 'pointer', textAlign: 'left' }}
                                            >
                                                {tx.activity.title}
                                            </button>
                                        )}
                                    </td>
                                    <td style={{ whiteSpace: 'nowrap', fontWeight: 700, color: tx.type === 'income' ? '#047857' : '#dc2626' }}>
                                        {tx.type === 'income' ? '+' : '-'}{formatMoney(tx.amount)}
                                    </td>
                                    <td style={{ fontSize: 13 }}>{tx.createdBy?.fullName || 'Ban Chủ nhiệm'}</td>
                                    {isAdmin && (
                                        <td>
                                            <div className="actions-cell">
                                                <button type="button" className="btn-refresh" onClick={() => openEdit(tx)} title="Chỉnh sửa">
                                                    <Pencil size={14} />
                                                </button>
                                                <button type="button" className="btn-reject" onClick={() => handleDelete(tx)} title="Xóa">
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
