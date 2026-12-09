import express from 'express';
import {
    getMyNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    getAuditLogs
} from '../controllers/systemController.js';
import { protect, adminOnly } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.get('/notifications', getMyNotifications);
router.patch('/notifications/read-all', markAllNotificationsRead);
router.patch('/notifications/:id/read', markNotificationRead);

router.get('/audit-logs', adminOnly, getAuditLogs);

export default router;
