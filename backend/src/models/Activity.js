import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const activitySchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },

    description: {
        type: String,
        default: ''
    },

    category: {
        type: String,
        enum: ['Tình nguyện', 'Sự kiện', 'Tập huấn', 'Gây quỹ', 'Sinh hoạt CLB'],
        default: 'Tình nguyện'
    },

    location: {
        type: String,
        default: ''
    },

    organizerDepartment: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
        default: null
    },

    maxParticipants: {
        type: Number,
        default: 0,
        min: 0
    },

    points: {
        type: Number,
        default: 5,
        min: 0
    },

    checkInCode: {
        type: String,
        default: () => randomUUID()
    },

    startTime: {
        type: Date,
        required: true
    },

    endTime: {
        type: Date,
        required: true
    },

    status: {
        type: String,
        enum: ['upcoming', 'ongoing', 'completed', 'cancelled'],
        default: 'upcoming'
    },

    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, {
    timestamps: true
});

activitySchema.index({ startTime: 1 });
activitySchema.index({ status: 1 });
activitySchema.index({ organizerDepartment: 1 });

const Activity = mongoose.model('Activity', activitySchema);

export default Activity;
