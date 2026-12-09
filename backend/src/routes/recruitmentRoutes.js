import express from 'express';
import {
    applyRecruitment,
    getRecruitments,
    updateRecruitmentStatus
} from '../controllers/recruitmentController.js';
import { protect, adminOnly } from '../middlewares/authMiddleware.js';
import { adminOrLeader, createRateLimiter } from '../middlewares/roleMiddleware.js';

const router = express.Router();
const applyLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 20 });

// Sinh vien ngoai CLB nop don truc tuyen
router.post('/apply', applyLimiter, applyRecruitment);

router.use(protect);
router.get('/', adminOrLeader, getRecruitments);
router.patch('/:id/status', adminOnly, updateRecruitmentStatus);

export default router;
