import mongoose from 'mongoose';
import FinanceTransaction from '../models/FinanceTransaction.js';
import { recordAudit } from '../services/auditService.js';

export const getTransactions = async (req, res) => {
    try {
        const { type = '', category = '', department = '', activity = '', keyword = '' } = req.query;
        const filter = {};
        if (type && ['income', 'expense'].includes(type)) filter.type = type;
        if (category) filter.category = category;
        if (department && mongoose.Types.ObjectId.isValid(department)) filter.department = department;
        if (activity && mongoose.Types.ObjectId.isValid(activity)) filter.activity = activity;
        if (keyword.trim()) {
            filter.$or = [
                { title: { $regex: keyword.trim(), $options: 'i' } },
                { note: { $regex: keyword.trim(), $options: 'i' } }
            ];
        }

        const [transactions, allTotals] = await Promise.all([
            FinanceTransaction.find(filter)
                .populate('activity', 'title')
                .populate('department', 'name code color')
                .populate('createdBy', 'fullName')
                .sort({ transactionDate: -1, createdAt: -1 })
                .lean(),
            FinanceTransaction.aggregate([
                { $group: { _id: '$type', total: { $sum: '$amount' } } }
            ])
        ]);

        const totalIncome = allTotals.find((t) => t._id === 'income')?.total || 0;
        const totalExpense = allTotals.find((t) => t._id === 'expense')?.total || 0;

        return res.json({
            success: true,
            summary: {
                totalIncome,
                totalExpense,
                balance: totalIncome - totalExpense
            },
            transactions
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const createTransaction = async (req, res) => {
    try {
        const {
            type,
            title,
            amount,
            category = 'Khác',
            transactionDate,
            activity = null,
            department = null,
            note = ''
        } = req.body;

        if (!['income', 'expense'].includes(type)) {
            return res.status(400).json({ success: false, message: 'Loại giao dịch không hợp lệ.' });
        }
        if (!title?.trim()) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập nội dung giao dịch.' });
        }
        const numericAmount = Number(amount);
        if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
            return res.status(400).json({ success: false, message: 'Số tiền phải lớn hơn 0.' });
        }

        const doc = await FinanceTransaction.create({
            type,
            title: title.trim(),
            amount: Math.round(numericAmount),
            category,
            transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
            activity: activity || null,
            department: department || null,
            note: String(note || '').trim(),
            createdBy: req.user.id
        });

        await doc.populate('activity', 'title');
        await doc.populate('department', 'name code color');
        await doc.populate('createdBy', 'fullName');

        await recordAudit({
            req,
            action: 'FINANCE_CREATE',
            targetType: 'FinanceTransaction',
            targetId: doc._id,
            details: `${type === 'income' ? 'Thu' : 'Chi'} ${doc.amount.toLocaleString('vi-VN')}đ: ${doc.title}`
        });

        return res.status(201).json({
            success: true,
            message: 'Ghi nhận giao dịch tài chính thành công.',
            transaction: doc
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const updateTransaction = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Mã giao dịch không hợp lệ.' });
        }
        const doc = await FinanceTransaction.findById(req.params.id);
        if (!doc) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy giao dịch.' });
        }

        const { type, title, amount, category, transactionDate, activity, department, note } = req.body;
        if (type && ['income', 'expense'].includes(type)) doc.type = type;
        if (title !== undefined) {
            if (!title.trim()) return res.status(400).json({ success: false, message: 'Nội dung giao dịch không được trống.' });
            doc.title = title.trim();
        }
        if (amount !== undefined) {
            const num = Number(amount);
            if (!Number.isFinite(num) || num <= 0) {
                return res.status(400).json({ success: false, message: 'Số tiền phải lớn hơn 0.' });
            }
            doc.amount = Math.round(num);
        }
        if (category !== undefined) doc.category = category;
        if (transactionDate) doc.transactionDate = new Date(transactionDate);
        if (activity !== undefined) doc.activity = activity || null;
        if (department !== undefined) doc.department = department || null;
        if (note !== undefined) doc.note = String(note || '').trim();

        await doc.save();
        await doc.populate('activity', 'title');
        await doc.populate('department', 'name code color');
        await doc.populate('createdBy', 'fullName');

        await recordAudit({
            req,
            action: 'FINANCE_UPDATE',
            targetType: 'FinanceTransaction',
            targetId: doc._id,
            details: `Cập nhật giao dịch "${doc.title}" (${doc.amount.toLocaleString('vi-VN')}đ)`
        });

        return res.json({ success: true, message: 'Cập nhật giao dịch thành công.', transaction: doc });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const deleteTransaction = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Mã giao dịch không hợp lệ.' });
        }
        const doc = await FinanceTransaction.findByIdAndDelete(req.params.id);
        if (!doc) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy giao dịch.' });
        }

        await recordAudit({
            req,
            action: 'FINANCE_DELETE',
            targetType: 'FinanceTransaction',
            targetId: doc._id,
            details: `Xóa giao dịch "${doc.title}" (${doc.amount.toLocaleString('vi-VN')}đ)`
        });

        return res.json({ success: true, message: 'Đã xóa giao dịch tài chính.' });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
