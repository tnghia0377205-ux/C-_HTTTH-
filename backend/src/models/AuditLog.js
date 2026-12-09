import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
    actor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    actorName: {
        type: String,
        default: 'Hệ thống'
    },
    actorRole: {
        type: String,
        default: ''
    },
    action: {
        type: String,
        required: true,
        trim: true
    },
    targetType: {
        type: String,
        required: true,
        trim: true
    },
    targetId: {
        type: String,
        default: ''
    },
    details: {
        type: String,
        default: ''
    },
    ipAddress: {
        type: String,
        default: ''
    }
}, {
    timestamps: true
});

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ actor: 1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export default AuditLog;
