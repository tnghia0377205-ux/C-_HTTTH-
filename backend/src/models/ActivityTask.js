import mongoose from 'mongoose';

const activityTaskSchema = new mongoose.Schema({
    activity: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Activity',
        required: true
    },
    title: {
        type: String,
        required: [true, 'Vui lòng nhập tên nhiệm vụ.'],
        trim: true,
        maxlength: 200
    },
    description: {
        type: String,
        trim: true,
        default: ''
    },
    assignee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    department: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
        default: null
    },
    deadline: {
        type: Date,
        default: null
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'medium'
    },
    status: {
        type: String,
        enum: ['todo', 'in_progress', 'done'],
        default: 'todo'
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, { timestamps: true });

activityTaskSchema.index({ activity: 1, status: 1 });
activityTaskSchema.index({ assignee: 1, status: 1 });

const ActivityTask = mongoose.model('ActivityTask', activityTaskSchema);

export default ActivityTask;
