import Notification from '../models/Notification.js';
import AuditLog from '../models/AuditLog.js';

export const getMyNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({ recipient: req.user.id })
            .sort({ createdAt: -1 })
            .limit(25)
            .lean();

        const unreadCount = await Notification.countDocuments({
            recipient: req.user.id,
            isRead: false
        });

        return res.json({ success: true, unreadCount, notifications });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const markNotificationRead = async (req, res) => {
    try {
        await Notification.findOneAndUpdate(
            { _id: req.params.id, recipient: req.user.id },
            { isRead: true }
        );
        return res.json({ success: true });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const markAllNotificationsRead = async (req, res) => {
    try {
        await Notification.updateMany({ recipient: req.user.id, isRead: false }, { isRead: true });
        return res.json({ success: true, message: 'Đã đánh dấu tất cả là đã đọc.' });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const getAuditLogs = async (req, res) => {
    try {
        const { action = '', keyword = '', page = 1, limit = 30 } = req.query;
        const filter = {};
        if (action) filter.action = action;
        if (keyword.trim()) {
            filter.$or = [
                { actorName: { $regex: keyword.trim(), $options: 'i' } },
                { action: { $regex: keyword.trim(), $options: 'i' } },
                { details: { $regex: keyword.trim(), $options: 'i' } }
            ];
        }

        const safeLimit = Math.min(100, Math.max(1, Number(limit) || 30));
        const safePage = Math.max(1, Number(page) || 1);

        const [logs, total] = await Promise.all([
            AuditLog.find(filter)
                .sort({ createdAt: -1 })
                .skip((safePage - 1) * safeLimit)
                .limit(safeLimit)
                .lean(),
            AuditLog.countDocuments(filter)
        ]);

        return res.json({ success: true, total, page: safePage, logs });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
