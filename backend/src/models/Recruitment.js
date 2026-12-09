import mongoose from 'mongoose';

const recruitmentSchema = new mongoose.Schema({
    fullName: {
        type: String,
        required: [true, 'Vui lòng nhập họ và tên.'],
        trim: true
    },
    email: {
        type: String,
        required: [true, 'Vui lòng nhập email.'],
        lowercase: true,
        trim: true
    },
    phone: {
        type: String,
        required: [true, 'Vui lòng nhập số điện thoại.'],
        trim: true
    },
    studentId: {
        type: String,
        trim: true,
        default: ''
    },
    faculty: {
        type: String,
        trim: true,
        default: ''
    },
    desiredDepartment: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
        default: null
    },
    skills: {
        type: String,
        trim: true,
        default: ''
    },
    motivation: {
        type: String,
        required: [true, 'Vui lòng chia sẻ lý do muốn tham gia CLB.'],
        trim: true
    },
    status: {
        type: String,
        enum: ['pending', 'interviewing', 'approved', 'rejected'],
        default: 'pending'
    },
    reviewNote: {
        type: String,
        default: ''
    },
    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    reviewedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

recruitmentSchema.index({ status: 1, createdAt: -1 });
recruitmentSchema.index({ email: 1 });

const Recruitment = mongoose.model('Recruitment', recruitmentSchema);

export default Recruitment;
