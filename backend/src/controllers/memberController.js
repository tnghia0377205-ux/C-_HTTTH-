import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Department from '../models/Department.js';
import ActivityRegistration from '../models/ActivityRegistration.js';
import Attendance from '../models/Attendance.js';
import Certificate from '../models/Certificate.js';
import { validateMemberPayload } from '../validators/memberValidator.js';
import { sendApprovalEmail } from '../services/emailService.js';
import { ensureUserQrCode, generateQrDataUrl } from '../services/qrService.js';
import { cleanupMemberReferences, syncMemberDepartmentLeadership, recalculateMemberPoints } from '../services/memberService.js';
import { calculateParticipationBatch } from '../services/certificateService.js';
import { recordAudit, notifyUsers } from '../services/auditService.js';

export const getMembers = async (req, res) => {
    try {
        const { keyword = '', status = '', department = '', role = '' } = req.query;
        const allowedRoles = req.user.role === 'admin'
            ? ['member', 'board_leader', 'admin']
            : ['member', 'board_leader'];

        const filter = {
            role: role && allowedRoles.includes(role)
                ? role
                : { $in: allowedRoles }
        };

        if (status) filter.status = status;
        if (department) filter.department = department;

        if (keyword.trim()) {
            filter.$or = [
                { fullName: { $regex: keyword.trim(), $options: 'i' } },
                { email: { $regex: keyword.trim(), $options: 'i' } },
                { studentId: { $regex: keyword.trim(), $options: 'i' } },
                { phone: { $regex: keyword.trim(), $options: 'i' } }
            ];
        }

        const members = await User.find(filter)
            .select('-password -resetOtpHash -resetOtpExpires')
            .populate('department', 'name code color')
            .sort({ createdAt: -1 });

        return res.json({
            success: true,
            total: members.length,
            members
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const getMemberById = async (req, res) => {
    try {
        const allowedRoles = req.user.role === 'admin'
            ? ['member', 'board_leader', 'admin']
            : ['member', 'board_leader'];

        const member = await User.findOne({
            _id: req.params.id,
            role: { $in: allowedRoles }
        })
            .select('-password -resetOtpHash -resetOtpExpires')
            .populate('department', 'name code color')
            .lean();

        if (!member) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy thành viên.' });
        }

        const [certBatch, certificate, registrations, attendances] = await Promise.all([
            calculateParticipationBatch([member]),
            Certificate.findOne({ member: member._id }).populate('issuedBy', 'fullName').lean(),
            ActivityRegistration.find({ member: member._id, status: 'registered' })
                .populate('activity', 'title startTime endTime location status points')
                .sort({ registeredAt: -1 })
                .lean(),
            Attendance.find({ member: member._id, status: 'present' })
                .populate('activity', 'title startTime location points status')
                .sort({ checkedAt: -1 })
                .lean()
        ]);

        const participation = certBatch.statsByMember.get(String(member._id)) || {
            totalActivities: 0,
            attendedActivities: 0,
            participationRate: 0,
            eligible: false,
            totalPoints: member.points || 0
        };

        return res.json({
            success: true,
            member,
            participation,
            certificate,
            registrations,
            attendances
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const createMember = async (req, res) => {
    try {
        const {
            fullName,
            email,
            password,
            status = 'active',
            role = 'member',
            department = null,
            clubPosition = 'Thành viên chính thức',
            studentId = '',
            phone = '',
            faculty = ''
        } = req.body;

        const validationError = validateMemberPayload({ fullName, email, role, clubPosition }, true);
        if (validationError) {
            return res.status(400).json({ success: false, message: validationError });
        }
        if (!password || String(password).length < 6) {
            return res.status(400).json({ success: false, message: 'Mật khẩu phải có ít nhất 6 ký tự.' });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const existing = await User.findOne({ email: normalizedEmail });
        if (existing) {
            return res.status(409).json({ success: false, message: 'Email đã tồn tại.' });
        }

        if (department) {
            const deptExists = await Department.exists({ _id: department });
            if (!deptExists) {
                return res.status(400).json({ success: false, message: 'Ban / Nhóm được chọn không tồn tại.' });
            }
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const normalizedRole = ['member', 'board_leader', 'admin'].includes(role) ? role : 'member';
        const resolvedPosition = normalizedRole === 'admin' && clubPosition === 'Thành viên chính thức'
            ? 'Ban Chủ nhiệm'
            : clubPosition;

        const member = await User.create({
            fullName: fullName.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: normalizedRole,
            status: ['active', 'pending', 'locked'].includes(status) ? status : 'active',
            department: department || null,
            clubPosition: resolvedPosition,
            studentId: String(studentId || '').trim(),
            phone: String(phone || '').trim(),
            faculty: String(faculty || '').trim(),
            approvedAt: status === 'active' ? new Date() : null
        });

        await syncMemberDepartmentLeadership({ user: member });
        await member.populate('department', 'name code color');

        await recordAudit({
            req,
            action: 'CREATE_MEMBER',
            targetType: 'User',
            targetId: member._id,
            details: `Tạo thành viên mới ${member.fullName} (${member.email})`
        });

        return res.status(201).json({
            success: true,
            message: 'Thêm thành viên thành công.',
            member
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const updateMember = async (req, res) => {
    try {
        const { fullName, email, status, role, department, clubPosition, studentId, phone, faculty } = req.body;
        const validationError = validateMemberPayload({ fullName, email, role, clubPosition }, false);
        if (validationError) {
            return res.status(400).json({ success: false, message: validationError });
        }

        const member = await User.findById(req.params.id);

        if (!member) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy thành viên.' });
        }

        const isSelf = String(member._id) === String(req.user.id);
        if (isSelf && role && role !== 'admin') {
            return res.status(400).json({ success: false, message: 'Không thể tự hạ quyền quản trị viên của tài khoản đang đăng nhập.' });
        }
        if (isSelf && status && status !== 'active') {
            return res.status(400).json({ success: false, message: 'Không thể tự khóa hoặc vô hiệu hóa tài khoản đang đăng nhập.' });
        }

        const prevDeptId = member.department;
        const prevPosition = member.clubPosition;

        if (fullName?.trim()) member.fullName = fullName.trim();

        if (email) {
            const normalizedEmail = email.toLowerCase().trim();
            const existing = await User.findOne({ email: normalizedEmail, _id: { $ne: member._id } });
            if (existing) {
                return res.status(409).json({ success: false, message: 'Email đã được sử dụng.' });
            }
            member.email = normalizedEmail;
        }

        if (department !== undefined) {
            if (department) {
                const deptExists = await Department.exists({ _id: department });
                if (!deptExists) {
                    return res.status(400).json({ success: false, message: 'Ban / Nhóm không tồn tại.' });
                }
                member.department = department;
            } else {
                member.department = null;
            }
        }

        if (role && ['member', 'board_leader', 'admin'].includes(role)) member.role = role;
        if (clubPosition) member.clubPosition = clubPosition;
        if (studentId !== undefined) member.studentId = String(studentId).trim();
        if (phone !== undefined) member.phone = String(phone).trim();
        if (faculty !== undefined) member.faculty = String(faculty).trim();

        if (status && ['active', 'pending', 'locked'].includes(status)) {
            member.status = status;
            if (status === 'active' && !member.approvedAt) {
                member.approvedAt = new Date();
            }
        }

        await member.save();
        await syncMemberDepartmentLeadership({ user: member, prevDepartmentId: prevDeptId, prevPosition });
        await recalculateMemberPoints(member._id);
        await member.populate('department', 'name code color');

        await recordAudit({
            req,
            action: 'UPDATE_MEMBER',
            targetType: 'User',
            targetId: member._id,
            details: `Cập nhật thông tin thành viên ${member.fullName}`
        });

        return res.json({
            success: true,
            message: 'Cập nhật thành viên thành công.',
            member
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const deleteMember = async (req, res) => {
    try {
        if (String(req.params.id) === String(req.user.id)) {
            return res.status(400).json({ success: false, message: 'Không thể tự xóa tài khoản đang đăng nhập.' });
        }

        const member = await User.findOneAndDelete({
            _id: req.params.id,
            role: { $in: ['member', 'board_leader'] }
        });

        if (!member) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy thành viên.' });
        }

        await cleanupMemberReferences(member._id);

        await recordAudit({
            req,
            action: 'DELETE_MEMBER',
            targetType: 'User',
            targetId: member._id,
            details: `Xóa thành viên ${member.fullName} (${member.email}) và dọn dữ liệu tham chiếu`
        });

        return res.json({
            success: true,
            message: 'Xóa thành viên thành công.'
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const getPendingMembers = async (req, res) => {
    try {
        const members = await User.find({
            role: { $in: ['member', 'board_leader'] },
            status: 'pending'
        })
            .select('-password -resetOtpHash -resetOtpExpires')
            .populate('department', 'name code color')
            .sort({ createdAt: -1 });

        return res.json({
            success: true,
            total: members.length,
            members
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const approveMember = async (req, res) => {
    try {
        const member = await User.findOneAndUpdate(
            {
                _id: req.params.id,
                role: { $in: ['member', 'board_leader'] },
                status: 'pending'
            },
            { status: 'active', approvedAt: new Date() },
            { new: true, runValidators: true }
        ).select('-password -resetOtpHash -resetOtpExpires');

        if (!member) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản đang chờ duyệt.' });
        }

        let emailSent = true;
        try {
            await sendApprovalEmail(member.email, member.fullName);
        } catch (err) {
            emailSent = false;
            console.warn('Approve member email skipped:', err.message);
        }

        await notifyUsers([member._id], {
            title: 'Tài khoản đã được duyệt',
            message: 'Chào mừng bạn chính thức gia nhập CLB Dấu Chân Tình Nguyện.',
            type: 'member',
            link: '/my-qr'
        });

        await recordAudit({
            req,
            action: 'APPROVE_MEMBER',
            targetType: 'User',
            targetId: member._id,
            details: `Duyệt thành viên ${member.fullName} (emailSent=${emailSent})`
        });

        return res.json({
            success: true,
            emailSent,
            message: emailSent
                ? 'Duyệt thành viên và gửi email thông báo thành công.'
                : 'Duyệt thành viên thành công (chưa gửi được email do chưa cấu hình SMTP).',
            member
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const rejectMember = async (req, res) => {
    try {
        const member = await User.findOneAndDelete({
            _id: req.params.id,
            role: { $in: ['member', 'board_leader'] },
            status: 'pending'
        });

        if (!member) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản đang chờ duyệt.' });
        }

        await recordAudit({
            req,
            action: 'REJECT_MEMBER',
            targetType: 'User',
            targetId: member._id,
            details: `Từ chối tài khoản chờ duyệt ${member.email}`
        });

        return res.json({ success: true, message: 'Đã từ chối và xóa tài khoản đăng ký.' });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const lockMember = async (req, res) => {
    try {
        if (String(req.params.id) === String(req.user.id)) {
            return res.status(400).json({ success: false, message: 'Không thể tự khóa tài khoản đang đăng nhập.' });
        }

        const member = await User.findOneAndUpdate(
            {
                _id: req.params.id,
                status: 'active'
            },
            { status: 'locked' },
            { new: true }
        ).select('-password -resetOtpHash -resetOtpExpires');

        if (!member) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy thành viên đang hoạt động.' });
        }

        await syncMemberDepartmentLeadership({ user: member, prevDepartmentId: member.department, prevPosition: member.clubPosition });

        await recordAudit({
            req,
            action: 'LOCK_MEMBER',
            targetType: 'User',
            targetId: member._id,
            details: `Khóa tài khoản ${member.email}`
        });

        return res.json({ success: true, message: 'Khóa tài khoản thành công.', member });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const unlockMember = async (req, res) => {
    try {
        const member = await User.findOneAndUpdate(
            {
                _id: req.params.id,
                status: 'locked'
            },
            { status: 'active' },
            { new: true }
        ).select('-password -resetOtpHash -resetOtpExpires');

        if (!member) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy thành viên đang bị khóa.' });
        }

        await recordAudit({
            req,
            action: 'UNLOCK_MEMBER',
            targetType: 'User',
            targetId: member._id,
            details: `Mở khóa tài khoản ${member.email}`
        });

        return res.json({ success: true, message: 'Mở khóa tài khoản thành công.', member });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const getMemberQR = async (req, res) => {
    try {
        const member = await User.findById(req.params.id);

        if (!member) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy thành viên.' });
        }

        const code = await ensureUserQrCode(member);
        const qrImage = await generateQrDataUrl(code);

        return res.json({
            success: true,
            member: { id: member._id, fullName: member.fullName, email: member.email, studentId: member.studentId },
            qrCode: code,
            qrImage
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const getMyQR = async (req, res) => {
    try {
        const member = await User.findById(req.user.id);
        if (!member) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản.' });
        }

        const code = await ensureUserQrCode(member);
        const qrImage = await generateQrDataUrl(code);

        return res.json({
            success: true,
            member: { id: member._id, fullName: member.fullName, email: member.email, studentId: member.studentId },
            qrCode: code,
            qrImage
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
