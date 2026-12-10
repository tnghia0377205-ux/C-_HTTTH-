import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { Html5Qrcode } from 'html5-qrcode';
import {
    Camera,
    CameraOff,
    CheckCircle,
    XCircle,
    RefreshCw,
    Users,
    CalendarDays,
    MapPin,
    Clock,
    QrCode,
    Trash2,
    UserCheck
} from 'lucide-react';

import {
    getActivitiesAPI,
    scanAttendanceAPI,
    manualAttendanceAPI,
    getAttendanceAPI,
    deleteAttendanceAPI
} from '../../services/clubActivityService';
import { getMembersAPI } from '../../services/memberService';

const getArray = (result) => {
    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.data)) return result.data;
    if (Array.isArray(result?.activities)) return result.activities;
    if (Array.isArray(result?.data?.activities)) return result.data.activities;
    if (Array.isArray(result?.attendances)) return result.attendances;
    if (Array.isArray(result?.data?.attendances)) return result.data.attendances;
    if (Array.isArray(result?.attendance)) return result.attendance;
    if (Array.isArray(result?.data?.attendance)) return result.data.attendance;
    return [];
};

const formatDate = (date) => {
    if (!date) return '--';
    return new Date(date).toLocaleString('vi-VN');
};

export default function Attendance() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [activities, setActivities] = useState([]);
    const [selectedActivity, setSelectedActivity] = useState(() => searchParams.get('activityId') || '');
    const [attendances, setAttendances] = useState([]);
    const [loading, setLoading] = useState(true);
    const [scanning, setScanning] = useState(false);
    const [message, setMessage] = useState(null);
    const [cameraError, setCameraError] = useState('');
    const [deletingId, setDeletingId] = useState('');
    const [members, setMembers] = useState([]);
    const [manualMemberId, setManualMemberId] = useState('');
    const [manualNote, setManualNote] = useState('');
    const [manualSubmitting, setManualSubmitting] = useState(false);

    const scannerRef = useRef(null);
    const lastScannedRef = useRef('');

    const loadActivities = async () => {
        try {
            const result = await getActivitiesAPI();
            setActivities(getArray(result));
        } catch (error) {
            console.error(error);
            setMessage({
                type: 'error',
                text: error.response?.data?.message || 'Không thể tải danh sách hoạt động.'
            });
        } finally {
            setLoading(false);
        }
    };

    const loadAttendances = async (activityId) => {
        if (!activityId) {
            setAttendances([]);
            return;
        }

        try {
            const result = await getAttendanceAPI(activityId);
            setAttendances(getArray(result));
        } catch (error) {
            console.error(error);
            setMessage({
                type: 'error',
                text: error.response?.data?.message || 'Không thể tải danh sách điểm danh.'
            });
        }
    };

    useEffect(() => {
        loadActivities();
        getMembersAPI({ limit: 300, status: 'active' })
            .then((res) => setMembers(res.members || []))
            .catch(() => setMembers([]));
    }, []);

    useEffect(() => {
        const paramId = searchParams.get('activityId');
        if (paramId && paramId !== selectedActivity) {
            setSelectedActivity(paramId);
        }
    }, [searchParams]);

    useEffect(() => {
        loadAttendances(selectedActivity);
    }, [selectedActivity]);

    useEffect(() => {
        const onSync = () => {
            if (selectedActivity) loadAttendances(selectedActivity);
        };
        window.addEventListener('clb:sync', onSync);
        return () => window.removeEventListener('clb:sync', onSync);
    }, [selectedActivity]);

    useEffect(() => {
        if (!scanning || !selectedActivity) return;

        let scanner;
        let cancelled = false;

        const startScanner = async () => {
            try {
                setCameraError('');

                scanner = new Html5Qrcode('attendance-qr-reader');
                scannerRef.current = scanner;

                await scanner.start(
                    { facingMode: 'environment' },
                    {
                        fps: 10,
                        qrbox: { width: 250, height: 250 },
                        aspectRatio: 1
                    },
                    async (decodedText) => {
                        if (cancelled || lastScannedRef.current === decodedText) return;

                        lastScannedRef.current = decodedText;

                        try {
                            const result = await scanAttendanceAPI(
                                selectedActivity,
                                decodedText
                            );

                            const memberName =
                                result?.attendance?.member?.fullName ||
                                'Thành viên';

                            setMessage({
                                type: 'success',
                                text: `Điểm danh thành công! ${memberName} đã có mặt.`
                            });

                            await loadAttendances(selectedActivity);
                        } catch (error) {
                            setMessage({
                                type: 'error',
                                text: error.response?.data?.message || 'Không thể điểm danh mã QR này.'
                            });
                        }

                        setTimeout(() => {
                            if (lastScannedRef.current === decodedText) {
                                lastScannedRef.current = '';
                            }
                        }, 2000);
                    },
                    () => {}
                );
            } catch (error) {
                console.error(error);
                setCameraError(
                    'Không thể mở camera. Hãy cấp quyền sử dụng camera cho trình duyệt và thử lại.'
                );
                setScanning(false);
            }
        };

        startScanner();

        return () => {
            cancelled = true;

            if (scanner) {
                scanner.stop()
                    .catch(() => {})
                    .finally(() => {
                        scanner.clear().catch(() => {});
                    });
            }

            scannerRef.current = null;
        };
    }, [scanning, selectedActivity]);

    const selectedActivityInfo = activities.find(
        (activity) => activity._id === selectedActivity
    );

    const startScanning = () => {
        if (!selectedActivity) {
            setMessage({
                type: 'error',
                text: 'Vui lòng chọn hoạt động trước khi điểm danh.'
            });
            return;
        }

        setMessage(null);
        setCameraError('');
        lastScannedRef.current = '';
        setScanning(true);
    };

    const stopScanning = () => {
        setScanning(false);
        lastScannedRef.current = '';
    };

    const exportAttendanceToExcel = () => {
        if (!attendances.length) {
            setMessage({
                type: 'error',
                text: 'Chưa có dữ liệu điểm danh để xuất.'
            });
            return;
        }

        const selected = activities.find(
            item => String(item._id || item.id) === String(selectedActivity)
        );

        const activityName = selected?.title || selected?.name || 'Hoat_dong';

        const rows = attendances.map((item, index) => ({
            'STT': index + 1,
            'Họ và tên': item.member?.fullName || 'Không xác định',
            'Mã SV': item.member?.studentId || '',
            'Ban': item.member?.department?.name || 'Chưa phân Ban',
            'Email': item.member?.email || '',
            'Thời gian điểm danh': item.checkedAt
                ? new Date(item.checkedAt).toLocaleString('vi-VN')
                : '',
            'Phương thức': item.method === 'manual' ? 'Thủ công' : 'Quét QR',
            'Trạng thái': item.status === 'present' ? 'Có mặt' : (item.status || 'Có mặt')
        }));

        const worksheet = XLSX.utils.json_to_sheet(rows);
        worksheet['!cols'] = [
            { wch: 8 },
            { wch: 26 },
            { wch: 16 },
            { wch: 24 },
            { wch: 30 },
            { wch: 24 },
            { wch: 16 },
            { wch: 16 }
        ];

        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Điểm danh');

        const safeName = activityName.replace(/[\\/:*?"<>|]/g, '_');

        XLSX.writeFile(
            workbook,
            `Danh_sach_diem_danh_${safeName}.xlsx`
        );
    };
    const refreshAttendance = () => {
        loadAttendances(selectedActivity);
    };

    const handleManualAttendance = async (e) => {
        e.preventDefault();
        if (!selectedActivity || !manualMemberId) return;
        try {
            setManualSubmitting(true);
            const res = await manualAttendanceAPI(
                selectedActivity,
                manualMemberId,
                manualNote || 'Điểm danh thủ công'
            );
            setMessage({
                type: 'success',
                text: res.message || 'Điểm danh thủ công thành công.'
            });
            setManualMemberId('');
            setManualNote('');
            await loadAttendances(selectedActivity);
        } catch (error) {
            setMessage({
                type: 'error',
                text: error.response?.data?.message || 'Điểm danh thủ công thất bại.'
            });
        } finally {
            setManualSubmitting(false);
        }
    };

    const handleDeleteAttendance = async (item) => {
        if (!item?._id) return;
        const confirmed = window.confirm(
            `Hủy điểm danh của ${item.member?.fullName || 'thành viên này'}? Điểm rèn luyện sẽ được tính lại tự động.`
        );
        if (!confirmed) return;

        try {
            setDeletingId(item._id);
            await deleteAttendanceAPI(item._id);
            setMessage({
                type: 'success',
                text: `Đã hủy điểm danh cho ${item.member?.fullName || 'thành viên'}.`
            });
            await loadAttendances(selectedActivity);
        } catch (error) {
            setMessage({
                type: 'error',
                text: error.response?.data?.message || 'Không thể hủy điểm danh.'
            });
        } finally {
            setDeletingId('');
        }
    };

    const styles = {
        page: {
            padding: '24px',
            maxWidth: '1200px',
            margin: '0 auto',
            color: '#1e293b'
        },
        header: {
            marginBottom: '24px'
        },
        title: {
            fontSize: '26px',
            fontWeight: 700,
            margin: '0 0 8px'
        },
        subtitle: {
            color: '#64748b',
            margin: 0
        },
        card: {
            background: '#fff',
            border: '1px solid #e2e8f0',
            borderRadius: '14px',
            padding: '22px',
            marginBottom: '20px',
            boxShadow: '0 2px 8px rgba(15,23,42,0.04)'
        },
        select: {
            width: '100%',
            padding: '12px',
            border: '1px solid #cbd5e1',
            borderRadius: '8px',
            fontSize: '15px',
            marginTop: '10px',
            background: '#fff'
        },
        button: {
            border: 0,
            borderRadius: '8px',
            padding: '11px 18px',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '14px'
        },
        primary: {
            background: '#2563eb',
            color: '#fff'
        },
        danger: {
            background: '#dc2626',
            color: '#fff'
        },
        secondary: {
            background: '#f1f5f9',
            color: '#334155'
        },
        stat: {
            background: '#fff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '18px'
        },
        table: {
            width: '100%',
            borderCollapse: 'collapse'
        },
        cell: {
            padding: '13px 12px',
            borderBottom: '1px solid #e2e8f0',
            textAlign: 'left',
            fontSize: '14px'
        }
    };

    return (
        <div style={styles.page}>
            <div style={styles.card}>
                <h3 style={{ marginTop: 0 }}>Chọn hoạt động</h3>

                <select
                    style={styles.select}
                    value={selectedActivity}
                    onChange={(event) => {
                        stopScanning();
                        setSelectedActivity(event.target.value);
                        setMessage(null);
                    }}
                    disabled={scanning}
                >
                    <option value="">Chọn hoạt động cần điểm danh</option>
                    {activities.map((activity) => (
                        <option key={activity._id} value={activity._id}>
                            {activity.title}
                        </option>
                    ))}
                </select>

                {selectedActivityInfo && (
                    <div style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '18px',
                        marginTop: '18px',
                        color: '#64748b',
                        fontSize: '14px'
                    }}>
                        <span>
                            <CalendarDays size={15} style={{ verticalAlign: 'middle' }} />{' '}
                            {formatDate(selectedActivityInfo.startTime)}
                        </span>
                        <span>
                            <MapPin size={15} style={{ verticalAlign: 'middle' }} />{' '}
                            {selectedActivityInfo.location || 'Chưa có địa điểm'}
                        </span>
                    </div>
                )}
            </div>

            <div style={styles.card}>
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px'
                }}>
                    <h3 style={{ margin: 0 }}>Quét mã QR thành viên</h3>

                    {!scanning ? (
                        <button
                            style={{ ...styles.button, ...styles.primary }}
                            onClick={startScanning}
                        >
                            <Camera size={18} /> Mở camera
                        </button>
                    ) : (
                        <button
                            style={{ ...styles.button, ...styles.danger }}
                            onClick={stopScanning}
                        >
                            <CameraOff size={18} /> Tắt camera
                        </button>
                    )}
                </div>

                <div
                    id="attendance-qr-reader"
                    style={{
                        width: '100%',
                        maxWidth: '500px',
                        margin: '22px auto 0',
                        display: scanning ? 'block' : 'none'
                    }}
                />

                {!scanning && (
                    <div style={{
                        textAlign: 'center',
                        padding: '38px 15px',
                        color: '#94a3b8'
                    }}>
                        <QrCode size={55} />
                        <p>Chọn hoạt động và nhấn Mở camera để bắt đầu quét.</p>
                    </div>
                )}

                {cameraError && (
                    <p style={{ color: '#dc2626', marginTop: '15px' }}>
                        {cameraError}
                    </p>
                )}

                {message && (
                    <div style={{
                        padding: '14px',
                        marginTop: '18px',
                        borderRadius: '9px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        background: message.type === 'success' ? '#dcfce7' : '#fee2e2',
                        color: message.type === 'success' ? '#166534' : '#991b1b'
                    }}>
                        {message.type === 'success'
                            ? <CheckCircle size={20} />
                            : <XCircle size={20} />
                        }
                        {message.text}
                    </div>
                )}

                {selectedActivity && (
                    <form
                        onSubmit={handleManualAttendance}
                        style={{
                            marginTop: '20px',
                            padding: '16px',
                            borderRadius: '10px',
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                            gap: '12px',
                            alignItems: 'end'
                        }}
                    >
                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: '#0f172a' }}>
                                Điểm danh thủ công (dành cho TV quên mã QR)
                            </label>
                            <select
                                value={manualMemberId}
                                onChange={(e) => setManualMemberId(e.target.value)}
                                style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff' }}
                            >
                                <option value="">-- Chọn thành viên đang hoạt động --</option>
                                {members.map((m) => {
                                    const alreadyChecked = attendances.some(
                                        (a) => String(a.member?._id || a.member) === String(m._id)
                                    );
                                    return (
                                        <option key={m._id} value={m._id} disabled={alreadyChecked}>
                                            {m.fullName} {m.studentId ? `(${m.studentId})` : ''} {alreadyChecked ? '- Đã điểm danh' : ''}
                                        </option>
                                    );
                                })}
                            </select>
                        </div>

                        <div>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: '#0f172a' }}>
                                Ghi chú điểm danh
                            </label>
                            <input
                                type="text"
                                placeholder="VD: Quên điện thoại, có mặt đúng giờ"
                                value={manualNote}
                                onChange={(e) => setManualNote(e.target.value)}
                                style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                            />
                        </div>

                        <div>
                            <button
                                type="submit"
                                disabled={!manualMemberId || manualSubmitting}
                                style={{
                                    ...styles.button,
                                    width: '100%',
                                    justifyContent: 'center',
                                    background: '#059669'
                                }}
                            >
                                <UserCheck size={16} />
                                {manualSubmitting ? 'Đang ghi nhận...' : 'Xác nhận có mặt'}
                            </button>
                        </div>
                    </form>
                )}
            </div>

            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '16px',
                marginBottom: '20px'
            }}>
                <div style={styles.stat}>
                    <Users size={22} color="#2563eb" />
                    <p style={{ color: '#64748b', margin: '10px 0 5px' }}>
                        Tổng lượt điểm danh
                    </p>
                    <strong style={{ fontSize: '26px' }}>
                        {attendances.length}
                    </strong>
                </div>

                <div style={styles.stat}>
                    <Clock size={22} color="#16a34a" />
                    <p style={{ color: '#64748b', margin: '10px 0 5px' }}>
                        Trạng thái camera
                    </p>
                    <strong style={{ fontSize: '18px' }}>
                        {scanning ? 'Đang hoạt động' : 'Đã tắt'}
                    </strong>
                </div>
            </div>

            <div style={styles.card}>
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                    marginBottom: '18px'
                }}>
                    <h3 style={{ margin: 0 }}>Danh sách đã điểm danh</h3>

                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <button
                            style={styles.button}
                            onClick={exportAttendanceToExcel}
                            disabled={!selectedActivity || attendances.length === 0}
                        >
                            Xuất Excel
                        </button>

                        <button
                            style={{ ...styles.button, ...styles.secondary }}
                            onClick={refreshAttendance}
                            disabled={!selectedActivity}
                        >
                            <RefreshCw size={16} /> Làm mới
                        </button>
                    </div>
                </div>

                {!selectedActivity ? (
                    <p style={{ color: '#64748b' }}>
                        Vui lòng chọn hoạt động để xem danh sách điểm danh.
                    </p>
                ) : attendances.length === 0 ? (
                    <p style={{ color: '#64748b' }}>
                        Chưa có thành viên nào điểm danh trong hoạt động này.
                    </p>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table style={styles.table}>
                            <thead>
                                <tr style={{ background: '#f8fafc' }}>
                                    <th style={styles.cell}>STT</th>
                                    <th style={styles.cell}>Họ và tên</th>
                                    <th style={styles.cell}>Mã SV / Ban</th>
                                    <th style={styles.cell}>Email</th>
                                    <th style={styles.cell}>Thời gian</th>
                                    <th style={styles.cell}>Phương thức</th>
                                    <th style={styles.cell}>Trạng thái</th>
                                    <th style={styles.cell}>Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>
                                {attendances.map((item, index) => (
                                    <tr key={item._id || index}>
                                        <td style={styles.cell}>{index + 1}</td>
                                        <td style={styles.cell}>
                                            {item.member?._id ? (
                                                <button
                                                    type="button"
                                                    onClick={() => navigate(`/members/${item.member._id}`)}
                                                    style={{
                                                        background: 'none',
                                                        border: 'none',
                                                        padding: 0,
                                                        color: '#0369a1',
                                                        fontWeight: 600,
                                                        cursor: 'pointer',
                                                        textAlign: 'left'
                                                    }}
                                                >
                                                    {item.member?.fullName || 'Không xác định'}
                                                </button>
                                            ) : (
                                                item.member?.fullName || 'Không xác định'
                                            )}
                                        </td>
                                        <td style={styles.cell}>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                                <span style={{ fontWeight: 600, fontSize: '13px' }}>
                                                    {item.member?.studentId || '--'}
                                                </span>
                                                <span style={{ fontSize: '12px', color: '#64748b' }}>
                                                    {item.member?.department?.name || 'Chưa phân Ban'}
                                                </span>
                                            </div>
                                        </td>
                                        <td style={styles.cell}>
                                            {item.member?.email || '--'}
                                        </td>
                                        <td style={styles.cell}>
                                            {formatDate(item.checkedAt)}
                                        </td>
                                        <td style={styles.cell}>
                                            <span style={{
                                                color: item.method === 'manual' ? '#b45309' : '#0369a1',
                                                background: item.method === 'manual' ? '#fef3c7' : '#e0f2fe',
                                                padding: '4px 8px',
                                                borderRadius: '12px',
                                                fontSize: '12px',
                                                fontWeight: 600
                                            }}>
                                                {item.method === 'manual' ? 'Thủ công' : 'Quét QR'}
                                            </span>
                                        </td>
                                        <td style={styles.cell}>
                                            <span style={{
                                                color: '#15803d',
                                                background: '#dcfce7',
                                                padding: '5px 9px',
                                                borderRadius: '20px',
                                                fontSize: '12px',
                                                fontWeight: 600
                                            }}>
                                                Có mặt
                                            </span>
                                        </td>
                                        <td style={styles.cell}>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteAttendance(item)}
                                                disabled={deletingId === item._id}
                                                title="Hủy lượt điểm danh này"
                                                style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '4px',
                                                    padding: '5px 10px',
                                                    borderRadius: '8px',
                                                    border: '1px solid #fecaca',
                                                    background: '#fef2f2',
                                                    color: '#dc2626',
                                                    fontSize: '12px',
                                                    fontWeight: 600,
                                                    cursor: deletingId === item._id ? 'not-allowed' : 'pointer'
                                                }}
                                            >
                                                <Trash2 size={14} />
                                                {deletingId === item._id ? 'Đang hủy...' : 'Hủy'}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}



