import mongoose from 'mongoose';
import User from '../models/User.js';
import Activity from '../models/Activity.js';
import ActivityRegistration from '../models/ActivityRegistration.js';
import Attendance from '../models/Attendance.js';
import { recordAudit, notifyUsers } from '../services/auditService.js';
import { recalculateMemberPoints } from '../services/memberService.js';

const validateLiveActivity = async (activityId) => {
    if (!mongoose.Types.ObjectId.isValid(activityId)) {
        return { error: { status: 400, message: 'Mã hoạt động không hợp lệ.' } };
    }
    const activity = await Activity.findById(activityId);
    if (!activity) {
        return { error: { status: 404, message: 'Không tìm thấy hoạt động.' } };
    }
    const now = new Date();
    if (activity.status === 'cancelled' || now < activity.startTime || now > activity.endTime) {
        return { error: { status: 400, message: 'Hoạt động chưa diễn ra, đã kết thúc hoặc đã bị hủy.' } };
    }
    return { activity };
};

const recordMemberAttendance = async ({ req, activity, member, checkedByUserId, method, note = '' }) => {
    const attendance = await Attendance.create({
        activity: activity._id,
        member: member._id,
        checkedBy: checkedByUserId,
        method,
        note
    });

    // Dong bo trang thai da dang ky neu thanh vien check-in truc tiep tai su kien
    await ActivityRegistration.findOneAndUpdate(
        { activity: activity._id, member: member._id },
        { $set: { status: 'registered', registeredAt: new Date() } },
        { upsert: true }
    );

    const newPoints = await recalculateMemberPoints(member._id);
    const addedPoints = Number(activity.points ?? 5);

    await notifyUsers([member._id], {
        title: 'Điểm danh thành công',
        message: `Bạn đã được ghi nhận tham gia "${activity.title}" (+${addedPoints} điểm, tổng ${newPoints} điểm).`,
        type: 'activity',
        link: `/activities/${activity._id}`
    });

    await recordAudit({
        req,
        action: `ATTENDANCE_${method.toUpperCase()}`,
        targetType: 'Attendance',
        targetId: attendance._id,
        details: `Điểm danh ${member.fullName} tại "${activity.title}" (${method})`
    });

    return { attendance, newPoints };
};

export const scanAttendance = async (req, res) => {
    try {
        const { activityId, qrCode } = req.body;
        if (!activityId || !qrCode) {
            return res.status(400).json({ success: false, message: 'Thiếu mã hoạt động hoặc mã QR.' });
        }

        const { activity, error } = await validateLiveActivity(activityId);
        if (error) return res.status(error.status).json({ success: false, message: error.message });

        const member = await User.findOne({
            qrCode: String(qrCode).trim(),
            role: { $in: ['member', 'board_leader'] },
            status: 'active'
        }).select('_id fullName email studentId qrCode');

        if (!member) {
            return res.status(404).json({ success: false, message: 'Mã QR không hợp lệ hoặc thành viên chưa kích hoạt.' });
        }

        const { attendance, newPoints } = await recordMemberAttendance({
            req,
            activity,
            member,
            checkedByUserId: req.user.id,
            method: 'qr_scan'
        });

        return res.status(201).json({
            success: true,
            message: 'Điểm danh thành công.',
            attendance: {
                _id: attendance._id,
                checkedAt: attendance.checkedAt,
                method: attendance.method,
                member: { id: member._id, fullName: member.fullName, email: member.email, points: newPoints },
                activity: { id: activity._id, title: activity.title }
            }
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: 'Thành viên này đã được điểm danh trong hoạt động.' });
        }
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const manualAttendance = async (req, res) => {
    try {
        const { activityId, memberId, note = 'Điểm danh thủ công' } = req.body;
        if (!activityId || !memberId) {
            return res.status(400).json({ success: false, message: 'Thiếu mã hoạt động hoặc mã thành viên.' });
        }

        if (!mongoose.Types.ObjectId.isValid(activityId) || !mongoose.Types.ObjectId.isValid(memberId)) {
            return res.status(400).json({ success: false, message: 'ID không hợp lệ.' });
        }

        const activity = await Activity.findById(activityId);
        if (!activity || activity.status === 'cancelled') {
            return res.status(404).json({ success: false, message: 'Không tìm thấy hoạt động hợp lệ.' });
        }

        const member = await User.findOne({ _id: memberId, status: 'active' }).select('_id fullName email');
        if (!member) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy thành viên đang hoạt động.' });
        }

        const { attendance, newPoints } = await recordMemberAttendance({
            req,
            activity,
            member,
            checkedByUserId: req.user.id,
            method: 'manual',
            note
        });

        return res.status(201).json({
            success: true,
            message: `Đã điểm danh thủ công cho ${member.fullName} (Tổng điểm: ${newPoints}).`,
            attendance
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: 'Thành viên này đã được điểm danh trong hoạt động.' });
        }
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const selfCheckInByEventCode = async (req, res) => {
    try {
        const { activityId, checkInCode } = req.body;
        if (!activityId || !checkInCode) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập mã check-in sự kiện.' });
        }

        const { activity, error } = await validateLiveActivity(activityId);
        if (error) return res.status(error.status).json({ success: false, message: error.message });

        if (String(activity.checkInCode) !== String(checkInCode).trim()) {
            return res.status(400).json({ success: false, message: 'Mã check-in sự kiện không chính xác.' });
        }

        const member = await User.findById(req.user.id).select('_id fullName email');
        const { attendance, newPoints } = await recordMemberAttendance({
            req,
            activity,
            member,
            checkedByUserId: req.user.id,
            method: 'event_qr',
            note: 'Thành viên tự check-in bằng mã QR sự kiện'
        });

        return res.status(201).json({
            success: true,
            message: `Check-in sự kiện thành công! Tổng điểm hiện tại: ${newPoints}.`,
            attendance
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: 'Bạn đã điểm danh hoạt động này rồi.' });
        }
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const getAttendanceByActivity = async (req, res) => {
    try {
        const { activityId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(activityId)) {
            return res.status(400).json({ success: false, message: 'Mã hoạt động không hợp lệ.' });
        }

        const activity = await Activity.findById(activityId);
        if (!activity) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy hoạt động.' });
        }

        const attendanceList = await Attendance.find({ activity: activityId })
            .populate({
                path: 'member',
                select: 'fullName email studentId department',
                populate: { path: 'department', select: 'name code' }
            })
            .populate('checkedBy', 'fullName')
            .sort({ checkedAt: -1 });

        return res.json({
            success: true,
            activity: { id: activity._id, title: activity.title, points: activity.points ?? 5 },
            total: attendanceList.length,
            attendance: attendanceList
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const deleteAttendance = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Mã điểm danh không hợp lệ.' });
        }

        const attendance = await Attendance.findByIdAndDelete(req.params.id);
        if (!attendance) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy bản ghi điểm danh.' });
        }

        const newPoints = await recalculateMemberPoints(attendance.member);

        await recordAudit({
            req,
            action: 'DELETE_ATTENDANCE',
            targetType: 'Attendance',
            targetId: attendance._id,
            details: `Hủy bản ghi điểm danh thành viên ${attendance.member} (điểm sau đồng bộ: ${newPoints})`
        });

        return res.json({
            success: true,
            message: 'Đã hủy lượt điểm danh và đồng bộ lại điểm thành viên.',
            newPoints
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
