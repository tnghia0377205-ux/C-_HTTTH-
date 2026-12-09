import express from 'express';
import {
    scanAttendance,
    manualAttendance,
    selfCheckInByEventCode,
    getAttendanceByActivity,
    deleteAttendance
} from '../controllers/attendanceController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { adminOrLeader } from '../middlewares/roleMiddleware.js';

const router = express.Router();

router.use(protect);

// Thanh vien tu check-in bang ma QR cua su kien
router.post('/self-checkin', selfCheckInByEventCode);

// Admin va Truong ban quet QR / diem danh thu cong / xem & huy luot diem danh
router.post('/scan', adminOrLeader, scanAttendance);
router.post('/manual', adminOrLeader, manualAttendance);
router.get('/activity/:activityId', adminOrLeader, getAttendanceByActivity);
router.delete('/:id', adminOrLeader, deleteAttendance);

export default router;
