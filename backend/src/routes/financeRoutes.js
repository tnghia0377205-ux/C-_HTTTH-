import express from 'express';
import {
    getTransactions,
    createTransaction,
    updateTransaction,
    deleteTransaction
} from '../controllers/financeController.js';
import { protect, adminOnly } from '../middlewares/authMiddleware.js';
import { adminOrLeader } from '../middlewares/roleMiddleware.js';

const router = express.Router();

router.use(protect);
router.get('/', adminOrLeader, getTransactions);
router.post('/', adminOnly, createTransaction);
router.put('/:id', adminOnly, updateTransaction);
router.delete('/:id', adminOnly, deleteTransaction);

export default router;
