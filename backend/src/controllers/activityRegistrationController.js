import mongoose from 'mongoose';
import Activity from '../models/Activity.js';
import ActivityRegistration from '../models/ActivityRegistration.js';
import Attendance from '../models/Attendance.js';
import { notifyUsers } from '../services/auditService.js';

export const registerActivity = async (req, res) => {
    try {
        const { activityId } = req.params;
        const memberId = req.user.id;

        if (!mongoose.Types.ObjectId.isValid(activityId)) {
            return res.status(400).json({ success: false, message: 'Mã hoạt động không hợp lệ.' });
        }

        const activity = await Activity.findById(activityId);
        if (!activity) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy hoạt động.' });
        }
        if (activity.status === 'cancelled') {
            return res.status(400).json({ success: false, message: 'Hoạt động đã bị hủy.' });
        }
        if (new Date() >= new Date(activity.startTime)) {
            return res.status(400).json({ success: false, message: 'Hoạt động đã bắt đầu hoặc kết thúc, không thể đăng ký.' });
        }

        let registration = await ActivityRegistration.findOne({ activity: activityId, member: memberId });
        if (registration && registration.status === 'registered') {
            return res.status(409).json({ success: false, message: 'Bạn đã đăng ký hoạt động này rồi.' });
        }

        if (activity.maxParticipants > 0) {
            const currentCount = await ActivityRegistration.countDocuments({
                activity: activityId,
                status: 'registered'
            });
            if (currentCount >= activity.maxParticipants) {
                return res.status(400).json({
                    success: false,
                    message: `Hoạt động đã đủ số lượng giới hạn (${activity.maxParticipants} thành viên).`
                });
            }
        }

        if (registration) {
            registration.status = 'registered';
            registration.registeredAt = new Date();
            await registration.save();
        } else {
            registration = await ActivityRegistration.create({ activity: activityId, member: memberId });
        }

        await notifyUsers([memberId], {
            title: 'Đăng ký hoạt động thành công',
            message: `Bạn đã đăng ký tham gia "${activity.title}".`,
            type: 'activity',
            link: `/activities/${activity._id}`
        });

        return res.status(201).json({
            success: true,
            message: 'Đăng ký hoạt động thành công.',
            data: registration
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Lỗi máy chủ khi đăng ký hoạt động.' });
    }
};

export const cancelActivityRegistration = async (req, res) => {
    try {
        const { activityId } = req.params;
        const memberId = req.user.id;

        const registration = await ActivityRegistration.findOne({
            activity: activityId,
            member: memberId,
            status: 'registered'
        });

        if (!registration) {
            return res.status(404).json({ success: false, message: 'Bạn chưa đăng ký hoạt động này.' });
        }

        const activity = await Activity.findById(activityId);
        if (!activity || new Date() >= new Date(activity.startTime)) {
            return res.status(400).json({ success: false, message: 'Không thể hủy đăng ký khi hoạt động đã bắt đầu.' });
        }

        registration.status = 'cancelled';
        await registration.save();

        return res.json({ success: true, message: 'Đã hủy đăng ký hoạt động.' });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Lỗi máy chủ khi hủy đăng ký.' });
    }
};

export const getMyActivityRegistrations = async (req, res) => {
    try {
        const registrations = await ActivityRegistration.find({
            member: req.user.id,
            status: 'registered'
        })
            .populate({
                path: 'activity',
                populate: { path: 'organizerDepartment', select: 'name code color' }
            })
            .sort({ registeredAt: -1 });

        return res.json({ success: true, data: registrations });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Không thể tải danh sách đăng ký.' });
    }
};

export const getRegistrationsByActivity = async (req, res) => {
    try {
        const { activityId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(activityId)) {
            return res.status(400).json({ success: false, message: 'Mã hoạt động không hợp lệ.' });
        }

        const [registrations, attendances] = await Promise.all([
            ActivityRegistration.find({ activity: activityId, status: 'registered' })
                .populate({
                    path: 'member',
                    select: 'fullName email studentId phone department clubPosition',
                    populate: { path: 'department', select: 'name code' }
                })
                .sort({ registeredAt: 1 })
                .lean(),
            Attendance.find({ activity: activityId }).select('member checkedAt method').lean()
        ]);

        const attMap = new Map(attendances.map((a) => [String(a.member), a]));
        const list = registrations
            .filter((r) => r.member)
            .map((r) => {
                const att = attMap.get(String(r.member._id));
                return {
                    ...r,
                    attended: Boolean(att),
                    checkedAt: att?.checkedAt || null,
                    checkMethod: att?.method || null
                };
            });

        return res.json({
            success: true,
            total: list.length,
            attendedCount: list.filter((x) => x.attended).length,
            registrations: list
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
