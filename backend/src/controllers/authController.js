import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import User from '../models/User.js';
import { generateToken } from '../utils/generateToken.js';
import { validateRegisterInput } from '../validators/authValidator.js';
import { recordAudit, notifyUsers } from '../services/auditService.js';
import { sendPasswordResetOtpEmail } from '../services/emailService.js';

const formatUserResponse = (user) => ({
    id: user._id,
    _id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    status: user.status,
    department: user.department || null,
    clubPosition: user.clubPosition || 'Thành viên chính thức',
    studentId: user.studentId || '',
    phone: user.phone || '',
    faculty: user.faculty || '',
    points: user.points || 0,
    approvedAt: user.approvedAt || null
});

export const register = async (req, res) => {
    try {
        const { fullName, email, password, studentId = '', phone = '', faculty = '' } = req.body;
        const validationError = validateRegisterInput({ fullName, email, password });
        if (validationError) {
            return res.status(400).json({ success: false, message: validationError });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(409).json({ success: false, message: 'Email đã được đăng ký.' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
            fullName: fullName.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            studentId: String(studentId || '').trim(),
            phone: String(phone || '').trim(),
            faculty: String(faculty || '').trim(),
            role: 'member',
            status: 'pending'
        });

        const admins = await User.find({ role: 'admin', status: 'active' }).select('_id').lean();
        await notifyUsers(admins.map(a => a._id), {
            title: 'Thành viên mới đăng ký',
            message: `${user.fullName} (${user.email}) vừa đăng ký tài khoản chờ duyệt.`,
            type: 'member',
            link: '/members/pending'
        });

        await recordAudit({
            req,
            actor: { _id: user._id, fullName: user.fullName, role: user.role },
            action: 'REGISTER_MEMBER',
            targetType: 'User',
            targetId: user._id,
            details: `Đăng ký tài khoản mới chờ duyệt: ${user.email}`
        });

        return res.status(201).json({
            success: true,
            message: 'Đăng ký thành công. Vui lòng chờ Ban Chủ nhiệm duyệt tài khoản.',
            user: formatUserResponse(user)
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email: email?.toLowerCase().trim() })
            .populate('department', 'name code color');

        if (!user) {
            return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không đúng.' });
        }

        const isMatch = await bcrypt.compare(password || '', user.password);
        if (!isMatch) {
            await recordAudit({
                req,
                actor: { _id: user._id, fullName: user.fullName, role: user.role },
                action: 'LOGIN_FAILED',
                targetType: 'User',
                targetId: user._id,
                details: `Nhập sai mật khẩu cho ${user.email}`
            });
            return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không đúng.' });
        }

        if (user.status !== 'active') {
            return res.status(403).json({
                success: false,
                message: user.status === 'pending'
                    ? 'Tài khoản đang chờ Ban Chủ nhiệm duyệt.'
                    : 'Tài khoản đã bị khóa.'
            });
        }

        const token = generateToken(user);
        await recordAudit({
            req,
            actor: { _id: user._id, fullName: user.fullName, role: user.role },
            action: 'LOGIN_SUCCESS',
            targetType: 'User',
            targetId: user._id,
            details: `Đăng nhập hệ thống (${user.role})`
        });

        return res.json({
            success: true,
            message: 'Đăng nhập thành công.',
            token,
            user: formatUserResponse(user)
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .select('-password -resetOtpHash -resetOtpExpires')
            .populate('department', 'name code color');

        if (!user) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản.' });
        }

        return res.json({ success: true, user: formatUserResponse(user) });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const updateProfile = async (req, res) => {
    try {
        const { fullName, studentId, phone, faculty } = req.body;
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản.' });
        }

        if (fullName?.trim()) user.fullName = fullName.trim();
        if (studentId !== undefined) user.studentId = String(studentId).trim();
        if (phone !== undefined) user.phone = String(phone).trim();
        if (faculty !== undefined) user.faculty = String(faculty).trim();

        await user.save();
        await user.populate('department', 'name code color');

        await recordAudit({
            req,
            action: 'UPDATE_PROFILE',
            targetType: 'User',
            targetId: user._id,
            details: `Cập nhật thông tin cá nhân`
        });

        return res.json({
            success: true,
            message: 'Cập nhật hồ sơ cá nhân thành công.',
            user: formatUserResponse(user)
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.' });
        }
        if (String(newPassword).length < 6) {
            return res.status(400).json({ success: false, message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
        }

        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản.' });
        }

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(400).json({ success: false, message: 'Mật khẩu hiện tại không chính xác.' });
        }

        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();

        await recordAudit({
            req,
            action: 'CHANGE_PASSWORD',
            targetType: 'User',
            targetId: user._id,
            details: 'Người dùng đổi mật khẩu tài khoản'
        });

        return res.json({ success: true, message: 'Đổi mật khẩu thành công.' });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const forgotPassword = async (req, res) => {
    try {
        const email = String(req.body?.email || '').toLowerCase().trim();
        if (!email) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập địa chỉ email.' });
        }

        const user = await User.findOne({ email });
        if (!user) {
            // Tra thong bao chung de tranh lo thong tin tai khoan
            return res.json({ success: true, message: 'Nếu email tồn tại trong hệ thống, mã OTP khôi phục đã được gửi.' });
        }

        const otpCode = String(crypto.randomInt(100000, 1000000));
        user.resetOtpHash = await bcrypt.hash(otpCode, 8);
        user.resetOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
        await user.save();

        let emailSent = true;
        try {
            await sendPasswordResetOtpEmail(user.email, user.fullName, otpCode);
        } catch (err) {
            emailSent = false;
            console.warn('Forgot password email warning:', err.message);
        }

        await recordAudit({
            req,
            actor: { _id: user._id, fullName: user.fullName, role: user.role },
            action: 'REQUEST_PASSWORD_RESET',
            targetType: 'User',
            targetId: user._id,
            details: `Yêu cầu OTP khôi phục mật khẩu (emailSent=${emailSent})`
        });

        return res.json({
            success: true,
            emailSent,
            message: emailSent
                ? 'Mã OTP 6 chữ số đã được gửi tới email của bạn (hiệu lực 10 phút).'
                : 'Hệ thống chưa cấu hình SMTP để gửi email OTP. Vui lòng liên hệ Ban Chủ nhiệm đặt lại mật khẩu.'
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const resetPassword = async (req, res) => {
    try {
        const email = String(req.body?.email || '').toLowerCase().trim();
        const otp = String(req.body?.otp || '').trim();
        const newPassword = String(req.body?.newPassword || '');

        if (!email || !otp || newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng nhập email, mã OTP và mật khẩu mới tối thiểu 6 ký tự.'
            });
        }

        const user = await User.findOne({ email });
        if (!user || !user.resetOtpHash || !user.resetOtpExpires || user.resetOtpExpires < new Date()) {
            return res.status(400).json({ success: false, message: 'Mã OTP không tồn tại hoặc đã hết hạn.' });
        }

        const validOtp = await bcrypt.compare(otp, user.resetOtpHash);
        if (!validOtp) {
            return res.status(400).json({ success: false, message: 'Mã OTP không chính xác.' });
        }

        user.password = await bcrypt.hash(newPassword, 10);
        user.resetOtpHash = null;
        user.resetOtpExpires = null;
        await user.save();

        await recordAudit({
            req,
            actor: { _id: user._id, fullName: user.fullName, role: user.role },
            action: 'RESET_PASSWORD_OTP',
            targetType: 'User',
            targetId: user._id,
            details: 'Đặt lại mật khẩu thành công bằng OTP email'
        });

        return res.json({ success: true, message: 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập ngay.' });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
