import mongoose from 'mongoose';
import Activity from '../models/Activity.js';
import ActivityRegistration from '../models/ActivityRegistration.js';
import ActivityTask from '../models/ActivityTask.js';
import Attendance from '../models/Attendance.js';
import FinanceTransaction from '../models/FinanceTransaction.js';
import User from '../models/User.js';
import { generateQrDataUrl } from '../services/qrService.js';
import { recordAudit, notifyUsers } from '../services/auditService.js';
import { recalculateMemberPoints } from '../services/memberService.js';

const getActivityStatus = (activity) => {
    const now = new Date();
    if (activity.status === 'cancelled') return 'cancelled';
    if (now < new Date(activity.startTime)) return 'upcoming';
    if (now <= new Date(activity.endTime)) return 'ongoing';
    return 'completed';
};

const enrichActivitiesWithCounts = async (activities) => {
    const ids = activities.map((a) => a._id);
    if (ids.length === 0) return [];

    const [regCounts, attCounts] = await Promise.all([
        ActivityRegistration.aggregate([
            { $match: { activity: { $in: ids }, status: 'registered' } },
            { $group: { _id: '$activity', count: { $sum: 1 } } }
        ]),
        Attendance.aggregate([
            { $match: { activity: { $in: ids }, status: 'present' } },
            { $group: { _id: '$activity', count: { $sum: 1 } } }
        ])
    ]);

    const regMap = new Map(regCounts.map((r) => [String(r._id), r.count]));
    const attMap = new Map(attCounts.map((a) => [String(a._id), a.count]));

    return activities.map((act) => {
        const plain = typeof act.toObject === 'function' ? act.toObject() : act;
        return {
            ...plain,
            status: getActivityStatus(plain),
            registeredCount: regMap.get(String(plain._id)) || 0,
            attendedCount: attMap.get(String(plain._id)) || 0
        };
    });
};

export const getPublicActivities = async (req, res) => {
    try {
        const activities = await Activity.find({ status: { $ne: 'cancelled' } })
            .select('title description category location startTime endTime status maxParticipants points organizerDepartment')
            .populate('organizerDepartment', 'name code color')
            .sort({ startTime: -1 })
            .limit(12)
            .lean();

        const enriched = await enrichActivitiesWithCounts(activities);
        return res.json({ success: true, activities: enriched });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const getActivities = async (req, res) => {
    try {
        const { keyword = '', status = '', category = '' } = req.query;
        const filter = {};
        if (category) filter.category = category;
        if (keyword.trim()) {
            filter.$or = [
                { title: { $regex: keyword.trim(), $options: 'i' } },
                { location: { $regex: keyword.trim(), $options: 'i' } },
                { description: { $regex: keyword.trim(), $options: 'i' } }
            ];
        }

        const activities = await Activity.find(filter)
            .populate('createdBy', 'fullName email')
            .populate('organizerDepartment', 'name code color')
            .sort({ startTime: -1 })
            .lean();

        let result = await enrichActivitiesWithCounts(activities);
        if (status) {
            result = result.filter((item) => item.status === status);
        }

        return res.json({ success: true, total: result.length, activities: result });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const getActivityById = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Mã hoạt động không hợp lệ.' });
        }

        const activity = await Activity.findById(req.params.id)
            .populate('createdBy', 'fullName email')
            .populate('organizerDepartment', 'name code color');

        if (!activity) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy hoạt động.' });
        }

        const [enriched] = await enrichActivitiesWithCounts([activity]);
        const myReg = await ActivityRegistration.findOne({
            activity: activity._id,
            member: req.user.id,
            status: 'registered'
        }).lean();

        const isOrganizer = ['admin', 'board_leader'].includes(req.user.role);
        let checkInQrImage = '';
        if (isOrganizer && activity.checkInCode) {
            checkInQrImage = await generateQrDataUrl(activity.checkInCode, '#087bd4');
        }

        return res.json({
            success: true,
            activity: {
                ...enriched,
                checkInCode: isOrganizer ? activity.checkInCode : undefined,
                checkInQrImage: isOrganizer ? checkInQrImage : undefined,
                isRegistered: Boolean(myReg)
            }
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const createActivity = async (req, res) => {
    try {
        const {
            title,
            description = '',
            category = 'Tình nguyện',
            location = '',
            organizerDepartment = null,
            maxParticipants = 0,
            points = 5,
            startTime,
            endTime
        } = req.body;

        if (!title?.trim() || !startTime || !endTime) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng nhập tên hoạt động, thời gian bắt đầu và kết thúc.'
            });
        }

        const start = new Date(startTime);
        const end = new Date(endTime);
        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
            return res.status(400).json({
                success: false,
                message: 'Thời gian hoạt động không hợp lệ (kết thúc phải sau bắt đầu).'
            });
        }

        const activity = await Activity.create({
            title: title.trim(),
            description: String(description || ''),
            category,
            location: String(location || ''),
            organizerDepartment: organizerDepartment || null,
            maxParticipants: Math.max(0, Number(maxParticipants) || 0),
            points: Math.max(0, Number(points) || 0),
            startTime: start,
            endTime: end,
            createdBy: req.user.id
        });

        await activity.populate('organizerDepartment', 'name code color');

        const activeMembers = await User.find({ status: 'active', _id: { $ne: req.user.id } })
            .select('_id')
            .lean();
        await notifyUsers(activeMembers.map((u) => u._id), {
            title: 'Hoạt động / Sự kiện mới',
            message: `${activity.title} (${new Date(activity.startTime).toLocaleDateString('vi-VN')})`,
            type: 'activity',
            link: `/activities/${activity._id}`
        });

        await recordAudit({
            req,
            action: 'CREATE_ACTIVITY',
            targetType: 'Activity',
            targetId: activity._id,
            details: `Tạo hoạt động "${activity.title}"`
        });

        return res.status(201).json({
            success: true,
            message: 'Tạo hoạt động thành công.',
            activity
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const updateActivity = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Mã hoạt động không hợp lệ.' });
        }

        const activity = await Activity.findById(req.params.id);
        if (!activity) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy hoạt động.' });
        }

        const {
            title,
            description,
            category,
            location,
            organizerDepartment,
            maxParticipants,
            points,
            startTime,
            endTime,
            status
        } = req.body;

        const nextStart = startTime !== undefined ? new Date(startTime) : activity.startTime;
        const nextEnd = endTime !== undefined ? new Date(endTime) : activity.endTime;

        if (Number.isNaN(nextStart.getTime()) || Number.isNaN(nextEnd.getTime()) || nextEnd <= nextStart) {
            return res.status(400).json({ success: false, message: 'Thời gian hoạt động không hợp lệ.' });
        }

        const prevPoints = activity.points;
        const prevStatus = activity.status;

        if (title !== undefined) {
            if (!title.trim()) {
                return res.status(400).json({ success: false, message: 'Tên hoạt động không được để trống.' });
            }
            activity.title = title.trim();
        }
        if (description !== undefined) activity.description = description;
        if (category !== undefined) activity.category = category;
        if (location !== undefined) activity.location = location;
        if (organizerDepartment !== undefined) activity.organizerDepartment = organizerDepartment || null;
        if (maxParticipants !== undefined) activity.maxParticipants = Math.max(0, Number(maxParticipants) || 0);
        if (points !== undefined) activity.points = Math.max(0, Number(points) || 0);
        if (startTime !== undefined) activity.startTime = nextStart;
        if (endTime !== undefined) activity.endTime = nextEnd;

        if (status !== undefined) {
            if (!['upcoming', 'ongoing', 'completed', 'cancelled'].includes(status)) {
                return res.status(400).json({ success: false, message: 'Trạng thái hoạt động không hợp lệ.' });
            }
            activity.status = status;
        }

        await activity.save();
        await activity.populate('organizerDepartment', 'name code color');

        // Neu thay doi diem CTXH hoac huy su kien -> dong bo lai diem cac thanh vien da diem danh
        if (prevPoints !== activity.points || prevStatus !== activity.status) {
            const attendeeIds = await Attendance.distinct('member', { activity: activity._id });
            await Promise.all(attendeeIds.map((uid) => recalculateMemberPoints(uid)));
        }

        await recordAudit({
            req,
            action: 'UPDATE_ACTIVITY',
            targetType: 'Activity',
            targetId: activity._id,
            details: `Cập nhật hoạt động "${activity.title}"`
        });

        return res.json({
            success: true,
            message: 'Cập nhật hoạt động thành công.',
            activity: {
                ...activity.toObject(),
                status: getActivityStatus(activity)
            }
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const deleteActivity = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Mã hoạt động không hợp lệ.' });
        }

        const activity = await Activity.findById(req.params.id);
        if (!activity) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy hoạt động.' });
        }

        const attendanceCount = await Attendance.countDocuments({ activity: activity._id });
        if (attendanceCount > 0) {
            return res.status(400).json({
                success: false,
                message: 'Hoạt động đã có dữ liệu điểm danh, không thể xóa.'
            });
        }

        await Promise.all([
            ActivityRegistration.deleteMany({ activity: activity._id }),
            ActivityTask.deleteMany({ activity: activity._id }),
            FinanceTransaction.updateMany({ activity: activity._id }, { $set: { activity: null } })
        ]);
        await activity.deleteOne();

        await recordAudit({
            req,
            action: 'DELETE_ACTIVITY',
            targetType: 'Activity',
            targetId: activity._id,
            details: `Xóa hoạt động "${activity.title}"`
        });

        return res.json({ success: true, message: 'Xóa hoạt động thành công.' });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
