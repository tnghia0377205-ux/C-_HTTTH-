import AuditLog from '../models/AuditLog.js';
import Notification from '../models/Notification.js';

export const recordAudit = async ({ req = null, actor = null, action, targetType, targetId = '', details = '' }) => {
    try {
        const userObj = actor || req?.user || null;
        await AuditLog.create({
            actor: userObj?.id || userObj?._id || null,
            actorName: userObj?.fullName || 'Hệ thống',
            actorRole: userObj?.role || '',
            action,
            targetType,
            targetId: targetId ? String(targetId) : '',
            details,
            ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || ''
        });
    } catch (err) {
        console.error('AuditLog write error:', err.message);
    }
};

export const notifyUsers = async (userIds, { title, message, type = 'system', link = '' }) => {
    try {
        const unique = [...new Set((userIds || []).filter(Boolean).map(String))];
        if (unique.length === 0) return;

        await Notification.insertMany(
            unique.map((recipient) => ({
                recipient,
                title,
                message,
                type,
                link
            })),
            { ordered: false }
        );
    } catch (err) {
        console.error('Notification write error:', err.message);
    }
};
