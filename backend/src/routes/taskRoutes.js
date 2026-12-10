import express from 'express';
import {
    getTasksByActivity,
    getMyTasks,
    createTask,
    updateTaskStatus,
    deleteTask
} from '../controllers/taskController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { adminOrLeader } from '../middlewares/roleMiddleware.js';

const router = express.Router();

router.use(protect);
router.get('/my', getMyTasks);
router.get('/activity/:activityId', getTasksByActivity);
router.post('/', adminOrLeader, createTask);
router.patch('/:id', updateTaskStatus);
router.delete('/:id', adminOrLeader, deleteTask);

export default router;
