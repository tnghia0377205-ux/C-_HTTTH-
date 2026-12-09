import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';

import {
    getCertificateSummaryAPI,
    getMyCertificateAPI,
    issueCertificateAPI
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
            setMessage('Cấp chứng nhận thành công!');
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

    const formatDate = (date) => {
        if (!date) return 'Chưa cấp';

        return new Date(date).toLocaleDateString('vi-VN');
    };

    const cardStyle = {
        background: '#fff',
        border: '1px solid #e5e7eb',
        borderRadius: '12px',
        padding: '20px'
    };

    const statNumberStyle = {
        fontSize: '28px',
        fontWeight: '700',
        marginTop: '8px',
        color: '#1e293b'
    };

    if (loading) {
        return <div className="certificate-page">Dang tai du lieu chứng nhận...</div>;
    }

    if (error && !data) {
        return (
            <div className="certificate-page">
                <h2>Chứng nhận</h2>
                <p style={{ color: '#dc2626' }}>{error}</p>
                <button onClick={loadData}>Thu lai</button>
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
                <div style={{ marginBottom: '24px' }}>
                    <h2 style={{ margin: 0, color: '#1e293b' }}>
                        Quản lý chứng nhận
                    </h2>
                    <p style={{ color: '#64748b', marginTop: '8px' }}>
                        Theo dõi kết quả tham gia và cấp chứng nhận cho thành viên CLB.
                    </p>
                </div>

                {error && (
                    <div style={{ color: '#dc2626', marginBottom: '16px' }}>
                        {error}
                    </div>
                )}

                {message && (
                    <div style={{ color: '#15803d', marginBottom: '16px' }}>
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
                                                    Da hoan tat
                                                </span>
                                            ) : (
                                                <button
                                                    disabled={!eligible || issuingId === member._id}
                                                    onClick={() => handleIssue(member._id)}
                                                    style={{
                                                        border: 'none',
                                                        borderRadius: '7px',
                                                        padding: '9px 12px',
                                                        background: eligible ? '#2563eb' : '#cbd5e1',
                                                        color: '#fff',
                                                        cursor: eligible ? 'pointer' : 'not-allowed'
                                                    }}
                                                >
                                                    {issuingId === member._id
                                                        ? 'Dang cap...'
                                                        : 'Cap chứng nhận'}
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}

                            {members.length === 0 && (
                                <tr>
                                    <td colSpan="6" style={{ ...tdStyle, textAlign: 'center' }}>
                                        Chua co thành viên nao de thong ke.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    }

    // Giao dien danh cho thành viên
    const stats = data?.stats || data || {};
    const certificate = data?.certificate;
    const eligible = stats.eligible ??
        (stats.totalActivities > 0 &&
        stats.attendedActivities * 2 >= stats.totalActivities);

    return (
        <div className="certificate-page">
            <h2 style={{ color: '#1e293b' }}>Chứng nhận cua toi</h2>
            <p style={{ color: '#64748b' }}>
                Theo doi ket qua tham gia cac hoạt động cua CLB.
            </p>

            <div style={{
                ...cardStyle,
                marginTop: '20px',
                maxWidth: '650px'
            }}>
                <h3>Ket qua tham gia</h3>

                <div style={{ margin: '20px 0' }}>
                    <div style={{ color: '#64748b' }}>So buoi da tham gia</div>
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
                    borderRadius: '8px',
                    background: eligible ? '#f0fdf4' : '#fff7ed',
                    color: eligible ? '#15803d' : '#c2410c',
                    fontWeight: '600'
                }}>
                    {eligible
                        ? 'Ban da du dieu kien nhan chứng nhận.'
                        : 'Ban chua du dieu kien. Can tham gia it nhat 50% so hoạt động da hoan thanh.'}
                </div>
            </div>

            <div style={{
                ...cardStyle,
                marginTop: '20px',
                maxWidth: '650px'
            }}>
                <h3>Thong tin chứng nhận</h3>

                {certificate ? (
                    <>
                        <p>
                            <strong>Mã chứng nhận:</strong>{' '}
                            {certificate.certificateCode}
                        </p>
                        <p>
                            <strong>Ngày cấp:</strong>{' '}
                            {formatDate(certificate.issuedAt)}
                        </p>
                        <p style={{ color: '#15803d', fontWeight: '600', marginBottom: 14 }}>
                            Chứng nhận đã được cấp hợp lệ.
                        </p>

                        <div style={{ border: '2px dashed #087f8c', borderRadius: 12, padding: 18, background: '#f8fafc', textAlign: 'center', marginBottom: 12 }}>
                            <div style={{ fontSize: 12, color: '#087f8c', fontWeight: 700, letterSpacing: 1 }}>CLB DẤU CHÂN TÌNH NGUYỆN</div>
                            <h3 style={{ margin: '6px 0', color: '#0f172a' }}>GIẤY CHỨNG NHẬN THAM GIA HOẠT ĐỘNG</h3>
                            <p style={{ margin: '6px 0', fontSize: 15 }}>Chứng nhận tình nguyện viên: <strong>{data?.member?.fullName}</strong></p>
                            <p style={{ fontSize: 13, color: '#475569' }}>
                                Đã tích cực tham gia <strong>{certificate.attendedActivities}/{certificate.totalActivities}</strong> hoạt động ({certificate.participationRate}%)
                            </p>
                            {certificate.verifyQrImage && (
                                <img src={certificate.verifyQrImage} alt="QR xác thực chứng nhận" style={{ width: 110, height: 110, margin: '10px auto' }} />
                            )}
                            <div style={{ fontSize: 11.5, color: '#64748b' }}>Mã xác thực: {certificate.certificateCode}</div>
                        </div>

                        <button
                            type="button"
                            onClick={() => window.print()}
                            style={{ padding: '9px 16px', borderRadius: 8, border: 'none', background: '#087bd4', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                        >
                            In Giấy chứng nhận (PDF)
                        </button>
                    </>
                ) : (
                    <p style={{ color: '#64748b' }}>
                        {eligible
                            ? 'Ban da du dieu kien. Vui lòng cho Ban Chu nhiem cap chứng nhận.'
                            : 'Hien tai ban chua duoc cap chứng nhận.'}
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
