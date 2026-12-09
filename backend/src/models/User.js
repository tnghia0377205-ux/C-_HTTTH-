import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import { CLUB_POSITIONS } from '../constants/roles.js';

const userSchema = new mongoose.Schema({
    fullName: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: true
    },

    role: {
        type: String,
        enum: ['admin', 'board_leader', 'member'],
        default: 'member'
    },

    status: {
        type: String,
        enum: ['active', 'pending', 'locked'],
        default: 'active'
    },

    // Nhom / Ban chuyen mon trong CLB
    department: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
        default: null
    },

    clubPosition: {
        type: String,
        enum: CLUB_POSITIONS,
        default: 'Thành viên chính thức'
    },

    studentId: {
        type: String,
        trim: true,
        default: ''
    },

    phone: {
        type: String,
        trim: true,
        default: ''
    },

    faculty: {
        type: String,
        trim: true,
        default: ''
    },

    points: {
        type: Number,
        default: 0,
        min: 0
    },

    approvedAt: {
        type: Date,
        default: null
    },

    // Ma QR rieng, tu dong tao cho moi tai khoan
    qrCode: {
        type: String,
        unique: true,
        sparse: true,
        default: () => randomUUID()
    },

    resetOtpHash: {
        type: String,
        default: null
    },

    resetOtpExpires: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

userSchema.index({ department: 1, status: 1 });
userSchema.index({ role: 1, status: 1 });

const User = mongoose.model('User', userSchema);

export default User;
