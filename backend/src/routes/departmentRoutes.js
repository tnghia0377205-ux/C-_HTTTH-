import express from 'express';
import {
    getDepartments,
    getDepartmentById,
    createDepartment,
    updateDepartment,
    deleteDepartment,
    assignMemberToDepartment
} from '../controllers/departmentController.js';
import { protect, adminOnly } from '../middlewares/authMiddleware.js';
import { adminOrLeader } from '../middlewares/roleMiddleware.js';

const router = express.Router();

// Cong khai danh sach Ban cho trang Tuyen thanh vien Portal & dropdown dang ky
router.get('/public', getDepartments);

router.use(protect);
router.get('/', getDepartments);
router.get('/:id', getDepartmentById);

router.post('/', adminOnly, createDepartment);
router.put('/:id', adminOnly, updateDepartment);
router.delete('/:id', adminOnly, deleteDepartment);
router.patch('/:id/assign-member', adminOrLeader, assignMemberToDepartment);

export default router;
