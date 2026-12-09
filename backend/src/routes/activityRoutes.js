import express from 'express';
import {
    getPublicActivities,
    getActivities,
    getActivityById,
    createActivity,
    updateActivity,
    deleteActivity
} from '../controllers/activityController.js';
import { protect, adminOnly } from '../middlewares/authMiddleware.js';
import { adminOrLeader } from '../middlewares/roleMiddleware.js';

const router = express.Router();

// Cong khai danh sach su kien cho Portal tuyen sinh/cong dong
router.get('/public', getPublicActivities);

router.use(protect);
router.get('/', getActivities);
router.get('/:id', getActivityById);

router.post('/', adminOrLeader, createActivity);
router.put('/:id', adminOrLeader, updateActivity);
router.delete('/:id', adminOnly, deleteActivity);

export default router;
