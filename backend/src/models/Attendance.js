import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema({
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

    checkedAt: {
        type: Date,
        default: Date.now
    },

    checkedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    method: {
        type: String,
        enum: ['qr_scan', 'manual', 'event_qr'],
        default: 'qr_scan'
    },

    note: {
        type: String,
        default: ''
    },

    status: {
        type: String,
        enum: ['present'],
        default: 'present'
    }
}, {
    timestamps: true
});

attendanceSchema.index({ activity: 1, member: 1 }, { unique: true });

const Attendance = mongoose.model('Attendance', attendanceSchema);

export default Attendance;
