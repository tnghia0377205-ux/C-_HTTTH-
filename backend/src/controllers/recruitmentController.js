import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import Recruitment from '../models/Recruitment.js';
import Department from '../models/Department.js';
import User from '../models/User.js';
import { isValidEmail } from '../validators/authValidator.js';
import { sendRecruitmentResultEmail } from '../services/emailService.js';
import { recordAudit, notifyUsers } from '../services/auditService.js';

export const applyRecruitment = async (req, res) => {
    try {
        const {
            fullName,
            email,
            phone,
            studentId = '',
            faculty = '',
            desiredDepartment = null,
            skills = '',
            motivation
        } = req.body;

        if (!fullName?.trim() || !email?.trim() || !phone?.trim() || !motivation?.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng nhập đầy đủ họ tên, email, số điện thoại và lý do tham gia.'
            });
        }
        if (!isValidEmail(email)) {
            return res.status(400).json({ success: false, message: 'Định dạng email không hợp lệ.' });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const existingPending = await Recruitment.findOne({
            email: normalizedEmail,
            status: { $in: ['pending', 'interviewing'] }
        });
        if (existingPending) {
            return res.status(409).json({
                success: false,
                message: 'Bạn đã nộp hồ sơ trước đó và đang trong quá trình xét duyệt.'
            });
        }

        const application = await Recruitment.create({
            fullName: fullName.trim(),
            email: normalizedEmail,
            phone: phone.trim(),
            studentId: String(studentId || '').trim(),
            faculty: String(faculty || '').trim(),
            desiredDepartment: desiredDepartment || null,
            skills: String(skills || '').trim(),
            motivation: motivation.trim()
        });

        const admins = await User.find({ role: 'admin', status: 'active' }).select('_id').lean();
        await notifyUsers(admins.map((a) => a._id), {
            title: 'Đơn ứng tuyển thành viên mới',
            message: `${application.fullName} (${application.studentId || application.email}) vừa nộp đơn đăng ký vào CLB.`,
            type: 'recruitment',
            link: '/recruitment'
        });

        await recordAudit({
            req,
            actor: { fullName: application.fullName, role: 'candidate' },
            action: 'SUBMIT_RECRUITMENT',
            targetType: 'Recruitment',
            targetId: application._id,
            details: `Nộp đơn tuyển thành viên (${application.email})`
        });

        return res.status(201).json({
            success: true,
            message: 'Nộp đơn ứng tuyển thành công. Ban Chủ nhiệm sẽ sớm liên hệ với bạn.',
            application
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const getRecruitments = async (req, res) => {
    try {
        const { status = '', department = '', keyword = '' } = req.query;
        const filter = {};
        if (status) filter.status = status;
        if (department) filter.desiredDepartment = department;
        if (keyword.trim()) {
            filter.$or = [
                { fullName: { $regex: keyword.trim(), $options: 'i' } },
                { email: { $regex: keyword.trim(), $options: 'i' } },
                { studentId: { $regex: keyword.trim(), $options: 'i' } }
            ];
        }

        const applications = await Recruitment.find(filter)
            .populate('desiredDepartment', 'name code color')
            .populate('reviewedBy', 'fullName')
            .sort({ createdAt: -1 })
            .lean();

        return res.json({ success: true, total: applications.length, applications });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const updateRecruitmentStatus = async (req, res) => {
    try {
        const { status, reviewNote = '', createAccount = true } = req.body;
        if (!['pending', 'interviewing', 'approved', 'rejected'].includes(status)) {
            return res.status(400).json({ success: false, message: 'Trạng thái hồ sơ không hợp lệ.' });
        }

        const application = await Recruitment.findById(req.params.id).populate('desiredDepartment', 'name');
        if (!application) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy hồ sơ ứng tuyển.' });
        }

        application.status = status;
        application.reviewNote = String(reviewNote || '').trim();
        application.reviewedBy = req.user.id;
        application.reviewedAt = new Date();
        await application.save();

        let tempPassword = '';
        let createdUser = null;

        if (status === 'approved' && createAccount) {
            const existingUser = await User.findOne({ email: application.email });
            if (!existingUser) {
                tempPassword = `Clb${crypto.randomInt(100000, 999999)}`;
                const hashedPassword = await bcrypt.hash(tempPassword, 10);
                createdUser = await User.create({
                    fullName: application.fullName,
                    email: application.email,
                    password: hashedPassword,
                    role: 'member',
                    status: 'active',
                    department: application.desiredDepartment?._id || null,
                    clubPosition: 'Thành viên chính thức',
                    studentId: application.studentId,
                    phone: application.phone,
                    faculty: application.faculty,
                    approvedAt: new Date()
                });
            } else if (existingUser.status === 'pending') {
                // Dong bo tai khoan da dang ky dang cho duyet neu trung email
                existingUser.status = 'active';
                existingUser.approvedAt = new Date();
                if (!existingUser.department && application.desiredDepartment?._id) {
                    existingUser.department = application.desiredDepartment._id;
                }
                if (!existingUser.studentId && application.studentId) existingUser.studentId = application.studentId;
                if (!existingUser.phone && application.phone) existingUser.phone = application.phone;
                if (!existingUser.faculty && application.faculty) existingUser.faculty = application.faculty;
                await existingUser.save();
                createdUser = existingUser;
            }
        }

        let emailSent = true;
        if (['interviewing', 'approved', 'rejected'].includes(status)) {
            try {
                await sendRecruitmentResultEmail({
                    email: application.email,
                    fullName: application.fullName,
                    status,
                    tempPassword,
                    departmentName: application.desiredDepartment?.name || ''
                });
            } catch (err) {
                emailSent = false;
                console.warn('Recruitment email warning:', err.message);
            }
        }

        await recordAudit({
            req,
            action: 'REVIEW_RECRUITMENT',
            targetType: 'Recruitment',
            targetId: application._id,
            details: `Chuyển hồ sơ ${application.fullName} sang trạng thái ${status}`
        });

        return res.json({
            success: true,
            emailSent,
            tempPassword: tempPassword || undefined,
            createdUserId: createdUser?._id || undefined,
            message: tempPassword
                ? `Đã duyệt tuyển và cấp tài khoản thành viên (mật khẩu tạm: ${tempPassword}).`
                : 'Cập nhật trạng thái hồ sơ ứng tuyển thành công.',
            application
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
