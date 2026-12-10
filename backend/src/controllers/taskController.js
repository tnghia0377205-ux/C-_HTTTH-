import mongoose from 'mongoose';
import ActivityTask from '../models/ActivityTask.js';
import Activity from '../models/Activity.js';
import { recordAudit, notifyUsers } from '../services/auditService.js';

const populateTask = (query) => query
    .populate('activity', 'title startTime status')
    .populate('assignee', 'fullName email studentId')
    .populate('department', 'name code color')
    .populate('createdBy', 'fullName');

export const getTasksByActivity = async (req, res) => {
    try {
        const { activityId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(activityId)) {
            return res.status(400).json({ success: false, message: 'Mã hoạt động không hợp lệ.' });
        }

        const tasks = await populateTask(
            ActivityTask.find({ activity: activityId }).sort({ createdAt: -1 })
        ).lean();

        return res.json({ success: true, tasks });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const getMyTasks = async (req, res) => {
    try {
        const tasks = await populateTask(
            ActivityTask.find({ assignee: req.user.id }).sort({ status: 1, deadline: 1, createdAt: -1 })
        ).lean();

        return res.json({ success: true, tasks });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const createTask = async (req, res) => {
    try {
        const {
            activityId,
            title,
            description = '',
            assignee = null,
            department = null,
            deadline = null,
            priority = 'medium'
        } = req.body;

        if (!mongoose.Types.ObjectId.isValid(activityId)) {
            return res.status(400).json({ success: false, message: 'Mã hoạt động không hợp lệ.' });
        }
        if (!title?.trim()) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập tên nhiệm vụ.' });
        }

        const activity = await Activity.findById(activityId).select('title');
        if (!activity) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy hoạt động.' });
        }

        const doc = await ActivityTask.create({
            activity: activityId,
            title: title.trim(),
            description: String(description || '').trim(),
            assignee: assignee || null,
            department: department || null,
            deadline: deadline ? new Date(deadline) : null,
            priority: ['low', 'medium', 'high'].includes(priority) ? priority : 'medium',
            createdBy: req.user.id
        });

        const task = await populateTask(ActivityTask.findById(doc._id)).lean();

        if (assignee) {
            await notifyUsers([assignee], {
                title: 'Bạn được giao nhiệm vụ mới',
                message: `Nhiệm vụ "${task.title}" trong hoạt động "${activity.title}".`,
                type: 'activity',
                link: `/activities/${activity._id}`
            });
        }

        await recordAudit({
            req,
            action: 'TASK_CREATE',
            targetType: 'ActivityTask',
            targetId: doc._id,
            details: `Phân công nhiệm vụ "${doc.title}" cho sự kiện "${activity.title}"`
        });

        return res.status(201).json({ success: true, message: 'Đã giao nhiệm vụ thành công.', task });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const updateTaskStatus = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Mã nhiệm vụ không hợp lệ.' });
        }

        const task = await ActivityTask.findById(req.params.id);
        if (!task) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy nhiệm vụ.' });
        }

        const isOrganizer = ['admin', 'board_leader'].includes(req.user.role);
        const isAssignee = task.assignee && String(task.assignee) === String(req.user.id);
        if (!isOrganizer && !isAssignee) {
            return res.status(403).json({ success: false, message: 'Bạn không có quyền cập nhật nhiệm vụ này.' });
        }

        const { status, title, description, assignee, department, deadline, priority } = req.body;
        if (status && ['todo', 'in_progress', 'done'].includes(status)) {
            task.status = status;
        }
        if (isOrganizer) {
            if (title?.trim()) task.title = title.trim();
            if (description !== undefined) task.description = String(description || '').trim();
            if (assignee !== undefined) task.assignee = assignee || null;
            if (department !== undefined) task.department = department || null;
            if (deadline !== undefined) task.deadline = deadline ? new Date(deadline) : null;
            if (priority && ['low', 'medium', 'high'].includes(priority)) task.priority = priority;
        }

        await task.save();
        const populated = await populateTask(ActivityTask.findById(task._id)).lean();

        await recordAudit({
            req,
            action: 'TASK_UPDATE',
            targetType: 'ActivityTask',
            targetId: task._id,
            details: `Cập nhật trạng thái nhiệm vụ "${task.title}" (${task.status})`
        });

        return res.json({ success: true, message: 'Đã cập nhật nhiệm vụ.', task: populated });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const deleteTask = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Mã nhiệm vụ không hợp lệ.' });
        }
        const task = await ActivityTask.findByIdAndDelete(req.params.id);
        if (!task) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy nhiệm vụ.' });
        }

        await recordAudit({
            req,
            action: 'TASK_DELETE',
            targetType: 'ActivityTask',
            targetId: task._id,
            details: `Xóa nhiệm vụ "${task.title}"`
        });

        return res.json({ success: true, message: 'Đã xóa nhiệm vụ.' });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
