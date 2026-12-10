import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { FileSpreadsheet, Award } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';

import {
    getCertificateSummaryAPI,
    getMyCertificateAPI,
    issueCertificateAPI,
    issueBatchCertificatesAPI
} from '../../services/certificateService.js';
import { getDepartmentsAPI } from '../../services/departmentService.js';

const CertificateList = () => {
    const navigate = useNavigate();
    const { isAdmin } = useAuth();

    const [data, setData] = useState(null);
    const [departments, setDepartments] = useState([]);
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [searchKeyword, setSearchKeyword] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [issuingId, setIssuingId] = useState(null);
    const [message, setMessage] = useState('');

    const loadData = async () => {
        try {
            setLoading(true);
            setError('');

            if (isAdmin) {
                const [result, deptRes] = await Promise.all([
                    getCertificateSummaryAPI(),
                    getDepartmentsAPI().catch(() => ({ departments: [] }))
                ]);
                setData(result);
                setDepartments(deptRes.departments || deptRes.data || []);
            } else {
                const result = await getMyCertificateAPI();
                setData(result);
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Không thể tải dữ liệu chứng nhận. Vui lòng thử lại.'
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
    }, [isAdmin]);

    const handleIssue = async (memberId) => {
        if (!window.confirm('Bạn có chắc muốn cấp chứng nhận cho thành viên này?')) {
            return;
        }

        try {
            setIssuingId(memberId);
            setMessage('');
            await issueCertificateAPI(memberId);
            setMessage('Cấp chứng nhận thành công.');
            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Không thể cấp chứng nhận. Vui lòng thử lại.'
            );
        } finally {
            setIssuingId(null);
        }
    };

    const handleBatchIssue = async () => {
        if (!window.confirm('Cấp chứng nhận hàng loạt cho toàn bộ thành viên đủ điều kiện chưa được cấp?')) {
            return;
        }
        try {
            setIssuingId('batch');
            setMessage('');
            setError('');
            const res = await issueBatchCertificatesAPI();
            setMessage(res.message || 'Đã xử lý cấp chứng nhận hàng loạt.');
            await loadData();
        } catch (err) {
            setError(err.response?.data?.message || 'Không thể cấp chứng nhận hàng loạt.');
        } finally {
            setIssuingId(null);
        }
    };

    const handleExportCertificates = (rowsSource = []) => {
        if (!rowsSource.length) {
            setError('Chưa có dữ liệu chứng nhận để xuất Excel.');
            return;
        }
        const rows = rowsSource.map((item, idx) => {
            const m = item.member || {};
            const s = item.stats || item;
            const c = item.certificate;
            return {
                STT: idx + 1,
                'Họ và tên': m.fullName || '',
                'MSSV': m.studentId || '',
                Email: m.email || '',
                Ban: m.department?.name || 'Chưa phân Ban',
                'Số buổi tham gia': `${s.attendedActivities ?? 0}/${s.totalActivities ?? 0}`,
                'Tỷ lệ (%)': s.participationRate ?? 0,
                'Điểm CTXH': s.totalPoints ?? 0,
                'Điều kiện': s.eligible ? 'Đủ điều kiện' : 'Chưa đủ',
                'Mã chứng nhận': c?.certificateCode || 'Chưa cấp',
                'Ngày cấp': c?.issuedAt ? new Date(c.issuedAt).toLocaleDateString('vi-VN') : ''
            };
        });
        const ws = XLSX.utils.json_to_sheet(rows);
        ws['!cols'] = [
            { wch: 6 }, { wch: 24 }, { wch: 14 }, { wch: 28 }, { wch: 24 },
            { wch: 16 }, { wch: 12 }, { wch: 12 }, { wch: 16 }, { wch: 22 }, { wch: 15 }
        ];
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Chung_nhan');
        XLSX.writeFile(wb, 'Danh_sach_Chung_nhan_CLB.xlsx');
    };

    const formatDate = (date) => {
        if (!date) return 'Chưa cấp';

        return new Date(date).toLocaleDateString('vi-VN');
    };

    const cardStyle = {
        background: '#fff',
        border: '1px solid rgba(15, 23, 42, 0.08)',
        borderRadius: '14px',
        padding: '20px',
        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)'
    };

    const statNumberStyle = {
        fontSize: '28px',
        fontWeight: '700',
        marginTop: '8px',
        color: '#0f172a'
    };

    if (loading) {
        return <div className="certificate-page">Đang tải dữ liệu chứng nhận...</div>;
    }

    if (error && !data) {
        return (
            <div className="certificate-page">
                <h2>Chứng nhận</h2>
                <p style={{ color: '#dc2626' }}>{error}</p>
                <button onClick={loadData}>Thử lại</button>
            </div>
        );
    }

    // Giao dien danh cho Admin
    if (isAdmin) {
        const rawMembers = data?.members || [];
        const keywordLower = searchKeyword.trim().toLowerCase();
        const members = rawMembers.filter((item) => {
            const m = item.member || {};
            const deptId = m.department?._id || m.department || '';
            if (departmentFilter && String(deptId) !== String(departmentFilter)) return false;
            if (keywordLower) {
                const hay = `${m.fullName || ''} ${m.email || ''} ${m.studentId || ''} ${m.department?.name || ''}`.toLowerCase();
                if (!hay.includes(keywordLower)) return false;
            }
            return true;
        });

        return (
            <div className="certificate-page">
                {error && (
                    <div className="pending-alert error" style={{ marginBottom: '16px' }}>
                        {error}
                    </div>
                )}

                {message && (
                    <div className="pending-alert success" style={{ marginBottom: '16px' }}>
                        {message}
                    </div>
                )}

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '16px',
                    marginBottom: '24px'
                }}>
                    <div style={cardStyle}>
                        <div style={{ color: '#64748b' }}>Tổng thành viên</div>
                        <div style={statNumberStyle}>{data?.totalMembers ?? rawMembers.length}</div>
                    </div>

                    <div style={cardStyle}>
                        <div style={{ color: '#64748b' }}>Đủ điều kiện</div>
                        <div style={{ ...statNumberStyle, color: '#16a34a' }}>
                            {data?.eligibleMembers ?? 0}
                        </div>
                    </div>

                    <div style={cardStyle}>
                        <div style={{ color: '#64748b' }}>Đã cấp chứng nhận</div>
                        <div style={{ ...statNumberStyle, color: '#2563eb' }}>
                            {data?.issuedCertificates ?? 0}
                        </div>
                    </div>

                    <div style={cardStyle}>
                        <div style={{ color: '#64748b' }}>Hoạt động hoàn thành</div>
                        <div style={statNumberStyle}>{data?.totalActivities ?? 0}</div>
                    </div>
                </div>

                <div style={{
                    ...cardStyle,
                    padding: '0',
                    overflowX: 'auto'
                }}>
                    <div style={{
                        padding: '20px 20px 12px',
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '12px',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                    }}>
                        <h3 style={{ margin: 0 }}>Danh sách thành viên ({members.length})</h3>
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                            <input
                                type="text"
                                placeholder="Tìm tên, email, MSSV..."
                                value={searchKeyword}
                                onChange={(e) => setSearchKeyword(e.target.value)}
                                style={{
                                    padding: '8px 12px',
                                    borderRadius: '8px',
                                    border: '1px solid #cbd5e1',
                                    fontSize: '14px'
                                }}
                            />
                            <select
                                value={departmentFilter}
                                onChange={(e) => setDepartmentFilter(e.target.value)}
                                style={{
                                    padding: '8px 12px',
                                    borderRadius: '8px',
                                    border: '1px solid #cbd5e1',
                                    fontSize: '14px',
                                    background: '#fff'
                                }}
                            >
                                <option value="">Tất cả các Ban</option>
                                {departments.map((dept) => (
                                    <option key={dept._id} value={dept._id}>{dept.name}</option>
                                ))}
                            </select>
                            <button
                                type="button"
                                className="btn-refresh"
                                onClick={() => handleExportCertificates(members)}
                            >
                                <FileSpreadsheet size={15} /> Xuất Excel
                            </button>
                            <button
                                type="button"
                                className="btn-approve"
                                disabled={issuingId === 'batch'}
                                onClick={handleBatchIssue}
                            >
                                <Award size={15} />
                                {issuingId === 'batch' ? 'Đang cấp...' : 'Cấp hàng loạt đủ ĐK'}
                            </button>
                        </div>
                    </div>

                    <table style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        minWidth: '920px'
                    }}>
                        <thead>
                            <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                                <th style={thStyle}>Thành viên</th>
                                <th style={thStyle}>Ban / MSSV</th>
                                <th style={thStyle}>Số buổi / Điểm</th>
                                <th style={thStyle}>Tỷ lệ</th>
                                <th style={thStyle}>Điều kiện</th>
                                <th style={thStyle}>Chứng nhận</th>
                                <th style={thStyle}>Thao tác</th>
                            </tr>
                        </thead>

                        <tbody>
                            {members.map((item) => {
                                const member = item.member || {};
                                const stats = item.stats || item;
                                const certificate = item.certificate;
                                const eligible = stats.eligible ??
                                    (stats.totalActivities > 0 &&
                                    stats.attendedActivities * 2 >= stats.totalActivities);

                                return (
                                    <tr key={member._id} style={{ borderTop: '1px solid #e5e7eb' }}>
                                        <td style={tdStyle}>
                                            <button
                                                type="button"
                                                onClick={() => navigate(`/members/${member._id}`)}
                                                style={{
                                                    background: 'none',
                                                    border: 'none',
                                                    padding: 0,
                                                    color: '#0369a1',
                                                    fontWeight: '700',
                                                    fontSize: '14px',
                                                    cursor: 'pointer',
                                                    textAlign: 'left'
                                                }}
                                            >
                                                {member.fullName || 'Chưa có tên'}
                                            </button>
                                            <div style={{ color: '#64748b', fontSize: '13px' }}>
                                                {member.email || ''}
                                            </div>
                                        </td>

                                        <td style={tdStyle}>
                                            <div style={{ fontWeight: 600, fontSize: '13px', color: '#334155' }}>
                                                {member.department?.name || 'Chưa phân Ban'}
                                            </div>
                                            <div style={{ fontSize: '12px', color: '#64748b' }}>
                                                {member.studentId ? `MSSV: ${member.studentId}` : '--'}
                                            </div>
                                        </td>

                                        <td style={tdStyle}>
                                            <div>
                                                {stats.attendedActivities ?? 0}/{stats.totalActivities ?? 0} buổi
                                            </div>
                                            <div style={{ fontSize: '12px', color: '#0f766e', fontWeight: 600 }}>
                                                {stats.totalPoints ?? 0} điểm
                                            </div>
                                        </td>

                                        <td style={tdStyle}>
                                            {stats.participationRate ?? 0}%
                                        </td>

                                        <td style={tdStyle}>
                                            <span style={{
                                                color: eligible ? '#15803d' : '#dc2626',
                                                fontWeight: '600'
                                            }}>
                                                {eligible ? 'Đủ điều kiện' : 'Chưa đủ'}
                                            </span>
                                        </td>

                                        <td style={tdStyle}>
                                            {certificate ? (
                                                <div>
                                                    <span style={{ color: '#15803d', fontWeight: '600' }}>
                                                        Đã cấp
                                                    </span>
                                                    <div style={{ fontSize: '12px', color: '#64748b' }}>
                                                        {certificate.certificateCode}
                                                    </div>
                                                </div>
                                            ) : (
                                                <span style={{ color: '#64748b' }}>Chưa cấp</span>
                                            )}
                                        </td>

                                        <td style={tdStyle}>
                                            {certificate ? (
                                                <span style={{ color: '#64748b' }}>
                                                    Đã hoàn tất
                                                </span>
                                            ) : (
                                                <button
                                                    disabled={!eligible || issuingId === member._id}
                                                    onClick={() => handleIssue(member._id)}
                                                    style={{
                                                        border: 'none',
                                                        borderRadius: '8px',
                                                        padding: '8px 12px',
                                                        background: eligible ? '#0f62c9' : '#cbd5e1',
                                                        color: '#fff',
                                                        fontWeight: 600,
                                                        fontSize: '13px',
                                                        cursor: eligible ? 'pointer' : 'not-allowed'
                                                    }}
                                                >
                                                    {issuingId === member._id
                                                        ? 'Đang cấp...'
                                                        : 'Cấp chứng nhận'}
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}

                            {members.length === 0 && (
                                <tr>
                                    <td colSpan="7" style={{ ...tdStyle, textAlign: 'center', color: '#64748b' }}>
                                        Chưa có thành viên nào để thống kê.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    }

    // Giao diện dành cho thành viên
    const stats = data?.stats || data || {};
    const certificate = data?.certificate;
    const eligible = stats.eligible ??
        (stats.totalActivities > 0 &&
        stats.attendedActivities * 2 >= stats.totalActivities);

    return (
        <div className="certificate-page">
            <div style={{
                ...cardStyle,
                maxWidth: '650px'
            }}>
                <h3>Kết quả tham gia</h3>

                <div style={{ margin: '20px 0' }}>
                    <div style={{ color: '#64748b' }}>Số buổi đã tham gia</div>
                    <div style={statNumberStyle}>
                        {stats.attendedActivities ?? 0}/{stats.totalActivities ?? 0}
                    </div>
                </div>

                <div style={{ margin: '20px 0' }}>
                    <div style={{ color: '#64748b' }}>Tỷ lệ tham gia</div>
                    <div style={statNumberStyle}>
                        {stats.participationRate ?? 0}%
                    </div>
                </div>

                <div style={{
                    padding: '14px',
                    borderRadius: '10px',
                    background: eligible ? '#ecfdf5' : '#fff7ed',
                    color: eligible ? '#15803d' : '#c2410c',
                    fontWeight: '600'
                }}>
                    {eligible
                        ? 'Bạn đã đủ điều kiện nhận chứng nhận.'
                        : 'Bạn chưa đủ điều kiện. Cần tham gia ít nhất 50% số hoạt động đã hoàn thành.'}
                </div>
            </div>

            <div style={{
                ...cardStyle,
                marginTop: '20px',
                maxWidth: '650px'
            }}>
                <h3>Thông tin chứng nhận</h3>

                {certificate ? (
                    <>
                        <p>
                            <strong>Mã chứng nhận:</strong>{' '}
                            <code>{certificate.certificateCode}</code>
                        </p>
                        <p>
                            <strong>Ngày cấp:</strong>{' '}
                            {formatDate(certificate.issuedAt)}
                        </p>
                        <p style={{ color: '#15803d', fontWeight: '600', marginBottom: 14 }}>
                            Chứng nhận đã được cấp hợp lệ.
                        </p>

                        <div style={{ border: '2px dashed #0d7a82', borderRadius: 12, padding: 20, background: '#f8fafc', textAlign: 'center', marginBottom: 14 }}>
                            <div style={{ fontSize: 12, color: '#0d7a82', fontWeight: 700 }}>CLB Dấu Chân Tình Nguyện</div>
                            <h3 style={{ margin: '6px 0', color: '#0f172a' }}>Giấy Chứng Nhận Tham Gia Hoạt Động</h3>
                            <p style={{ margin: '6px 0', fontSize: 15 }}>Chứng nhận tình nguyện viên: <strong>{data?.member?.fullName}</strong></p>
                            <p style={{ fontSize: 13, color: '#475569' }}>
                                Đã tích cực tham gia <strong>{certificate.attendedActivities}/{certificate.totalActivities}</strong> hoạt động ({certificate.participationRate}%)
                            </p>
                            {certificate.verifyQrImage && (
                                <img src={certificate.verifyQrImage} alt="QR xác thực chứng nhận" style={{ width: 110, height: 110, margin: '10px auto' }} />
                            )}
                            <div style={{ fontSize: 12, color: '#64748b' }}>
                                Mã xác thực: <code>{certificate.certificateCode}</code>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => window.print()}
                            style={{ padding: '9px 16px', borderRadius: 8, border: 'none', background: '#0f62c9', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                        >
                            In Giấy chứng nhận (PDF)
                        </button>
                    </>
                ) : (
                    <p style={{ color: '#64748b' }}>
                        {eligible
                            ? 'Bạn đã đủ điều kiện. Vui lòng chờ Ban Chủ nhiệm cấp chứng nhận.'
                            : 'Hiện tại bạn chưa được cấp chứng nhận.'}
                    </p>
                )}
            </div>
        </div>
    );
};

const thStyle = {
    padding: '14px 16px',
    color: '#475569',
    fontSize: '13px',
    whiteSpace: 'nowrap'
};

const tdStyle = {
    padding: '14px 16px',
    color: '#334155',
    fontSize: '14px',
    verticalAlign: 'middle'
};

export default CertificateList;
