import mongoose from 'mongoose';
import { randomBytes } from 'node:crypto';

const certificateSchema = new mongoose.Schema({
    member: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },

    totalActivities: {
        type: Number,
        required: true,
        min: 0
    },

    attendedActivities: {
        type: Number,
        required: true,
        min: 0
    },

    participationRate: {
        type: Number,
        required: true,
        min: 0,
        max: 100
    },

    certificateCode: {
        type: String,
        unique: true,
        required: true,
        default: () => `CLB-${Date.now()}-${randomBytes(3).toString('hex').toUpperCase()}`
    },

    issuedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    issuedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

const Certificate = mongoose.model('Certificate', certificateSchema);

export default Certificate;
