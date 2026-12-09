import express from 'express';
import {
    getMembers,
    getMemberById,
    createMember,
    updateMember,
    deleteMember,
    getPendingMembers,
    approveMember,
    rejectMember,
    lockMember,
    unlockMember,
    getMemberQR,
    getMyQR
} from '../controllers/memberController.js';
import { protect, adminOnly } from '../middlewares/authMiddleware.js';
import { adminOrLeader } from '../middlewares/roleMiddleware.js';

const router = express.Router();

router.use(protect);

// Tat ca thanh vien xem QR cua chinh minh
router.get('/my-qr', getMyQR);

// Admin va Truong ban duoc xem danh sach thanh vien (de quan ly nhom va diem danh)
router.get('/', adminOrLeader, getMembers);
router.get('/pending', adminOnly, getPendingMembers);
router.get('/:id/qr', adminOrLeader, getMemberQR);
router.get('/:id', adminOrLeader, getMemberById);

// Chi Admin tao, duyet, khoa, sua, xoa
router.use(adminOnly);
router.post('/', createMember);
router.patch('/:id/approve', approveMember);
router.delete('/:id/reject', rejectMember);
router.patch('/:id/lock', lockMember);
router.patch('/:id/unlock', unlockMember);
router.put('/:id', updateMember);
router.delete('/:id', deleteMember);

export default router;
