import mongoose from 'mongoose';

const activityRegistrationSchema = new mongoose.Schema({
    activity: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Activity',
        required: true
    },
    member: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    registeredAt: {
        type: Date,
        default: Date.now
    },
    status: {
        type: String,
        enum: ['registered', 'cancelled'],
        default: 'registered'
    }
}, { timestamps: true });

// Moi thanh vien chi co mot ban ghi dang ky cho moi hoat dong
activityRegistrationSchema.index(
    { activity: 1, member: 1 },
    { unique: true }
);

const ActivityRegistration = mongoose.model(
    'ActivityRegistration',
    activityRegistrationSchema
);

export default ActivityRegistration;
