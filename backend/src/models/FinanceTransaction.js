import mongoose from 'mongoose';

const financeTransactionSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ['income', 'expense'],
        required: [true, 'Vui lòng chọn loại giao dịch Thu hoặc Chi.']
    },
    title: {
        type: String,
        required: [true, 'Vui lòng nhập nội dung giao dịch.'],
        trim: true,
        maxlength: 200
    },
    amount: {
        type: Number,
        required: [true, 'Vui lòng nhập số tiền hợp lệ.'],
        min: [1, 'Số tiền phải lớn hơn 0.']
    },
    category: {
        type: String,
        enum: ['Quỹ thành viên', 'Tài trợ', 'Tổ chức sự kiện', 'Hậu cần & Vật tư', 'Truyền thông', 'Khác'],
        default: 'Khác'
    },
    transactionDate: {
        type: Date,
        default: Date.now
    },
    activity: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Activity',
        default: null
    },
    department: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
        default: null
    },
    note: {
        type: String,
        trim: true,
        default: ''
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, { timestamps: true });

financeTransactionSchema.index({ type: 1, transactionDate: -1 });
financeTransactionSchema.index({ activity: 1 });
financeTransactionSchema.index({ department: 1 });

const FinanceTransaction = mongoose.model('FinanceTransaction', financeTransactionSchema);

export default FinanceTransaction;
