import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';

import {
    createMemberAPI,
    updateMemberAPI,
    getMemberByIdAPI
} from '../../services/memberService.js';
import { getDepartmentsAPI } from '../../services/departmentService.js';

const POSITIONS = ['Ban Chủ nhiệm', 'Trưởng ban', 'Phó ban', 'Thành viên chính thức', 'Cộng tác viên'];

export default function MemberForm() {
    const navigate = useNavigate();
    const { id } = useParams();
    const isEdit = Boolean(id);

    const [departments, setDepartments] = useState([]);
    const [form, setForm] = useState({
        fullName: '',
        email: '',
        password: '',
        status: 'active',
        role: 'member',
        department: '',
        clubPosition: 'Thành viên chính thức',
        studentId: '',
        phone: '',
        faculty: ''
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        getDepartmentsAPI()
            .then((res) => setDepartments(res.departments || []))
            .catch(() => {});
    }, []);

    useEffect(() => {
        const loadMember = async () => {
            if (!isEdit) return;
            try {
                const data = await getMemberByIdAPI(id);
                const member = data.member;
                if (!member) {
                    setError('Không tìm thấy thành viên.');
                    return;
                }
                setForm({
                    fullName: member.fullName || '',
                    email: member.email || '',
                    password: '',
                    status: member.status || 'active',
                    role: member.role || 'member',
                    department: member.department?._id || member.department || '',
                    clubPosition: member.clubPosition || 'Thành viên chính thức',
                    studentId: member.studentId || '',
                    phone: member.phone || '',
                    faculty: member.faculty || ''
                });
            } catch (err) {
                setError(err.response?.data?.message || 'Không thể tải thông tin thành viên.');
            }
        };
        loadMember();
    }, [id, isEdit]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((previous) => ({ ...previous, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!form.fullName.trim() || !form.email.trim()) {
            setError('Vui lòng nhập họ tên và email.');
            return;
        }
        if (!isEdit && form.password.length < 6) {
            setError('Mật khẩu phải có ít nhất 6 ký tự.');
            return;
        }

        const payload = {
            fullName: form.fullName,
            email: form.email,
            status: form.status,
            role: form.role,
            department: form.department || null,
            clubPosition: form.clubPosition,
            studentId: form.studentId,
            phone: form.phone,
            faculty: form.faculty
        };
        if (!isEdit) payload.password = form.password;

        try {
            setLoading(true);
            if (isEdit) {
                await updateMemberAPI(id, payload);
                alert('Cập nhật thành viên thành công.');
            } else {
                await createMemberAPI(payload);
                alert('Thêm thành viên thành công.');
            }
            navigate('/members');
        } catch (err) {
            setError(err.response?.data?.message || 'Không thể lưu thông tin thành viên.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="member-page">
            <button className="member-back-button" onClick={() => navigate('/members')}>
                <ArrowLeft size={18} />
                Quay lại danh sách
            </button>

            <div className="member-form-card">
                <h1>{isEdit ? 'Cập nhật thành viên' : 'Thêm thành viên mới'}</h1>
                <p>Nhập thông tin tài khoản, Ban chuyên môn và chức vụ CLB</p>

                {error && <div className="member-error">{error}</div>}

                <form onSubmit={handleSubmit}>
                    <div className="member-form-group">
                        <label>Họ và tên *</label>
                        <input name="fullName" value={form.fullName} onChange={handleChange} placeholder="Nhập họ và tên" required />
                    </div>

                    <div className="member-form-group">
                        <label>Email *</label>
                        <input type="email" name="email" value={form.email} onChange={handleChange} placeholder="example@gmail.com" required />
                    </div>

                    {!isEdit && (
                        <div className="member-form-group">
                            <label>Mật khẩu *</label>
                            <input type="password" name="password" value={form.password} onChange={handleChange} placeholder="Tối thiểu 6 ký tự" minLength={6} required />
                        </div>
                    )}

                    <div className="member-form-group">
                        <label>Mã sinh viên</label>
                        <input name="studentId" value={form.studentId} onChange={handleChange} placeholder="VD: 4651050..." />
                    </div>

                    <div className="member-form-group">
                        <label>Số điện thoại</label>
                        <input name="phone" value={form.phone} onChange={handleChange} placeholder="09..." />
                    </div>

                    <div className="member-form-group">
                        <label>Khoa / Lớp</label>
                        <input name="faculty" value={form.faculty} onChange={handleChange} placeholder="VD: Khoa CNTT - K46" />
                    </div>

                    <div className="member-form-group">
                        <label>Ban / Nhóm chuyên môn</label>
                        <select name="department" value={form.department} onChange={handleChange}>
                            <option value="">Chưa phân Ban</option>
                            {departments.map((d) => (
                                <option key={d._id} value={d._id}>{d.name} ({d.code})</option>
                            ))}
                        </select>
                    </div>

                    <div className="member-form-group">
                        <label>Chức vụ trong CLB</label>
                        <select name="clubPosition" value={form.clubPosition} onChange={handleChange}>
                            {POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                        </select>
                    </div>

                    <div className="member-form-group">
                        <label>Quyền hệ thống</label>
                        <select name="role" value={form.role} onChange={handleChange}>
                            <option value="member">Thành viên (member)</option>
                            <option value="board_leader">Trưởng ban / Điều phối (board_leader)</option>
                            <option value="admin">Ban Chủ nhiệm / Quản trị viên (admin)</option>
                        </select>
                    </div>

                    <div className="member-form-group">
                        <label>Trạng thái</label>
                        <select name="status" value={form.status} onChange={handleChange}>
                            <option value="active">Đang hoạt động</option>
                            <option value="pending">Chờ duyệt</option>
                            <option value="locked">Đã khóa</option>
                        </select>
                    </div>

                    <div className="member-form-actions">
                        <button type="button" className="member-cancel-button" onClick={() => navigate('/members')}>Hủy</button>
                        <button type="submit" className="member-add-button" disabled={loading}>
                            <Save size={18} />
                            {loading ? 'Đang lưu...' : 'Lưu thông tin'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
