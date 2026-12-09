import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Vui lòng nhập tên Ban / Nhóm.'],
        unique: true,
        trim: true
    },
    code: {
        type: String,
        required: [true, 'Vui lòng nhập mã Ban / Nhóm.'],
        unique: true,
        uppercase: true,
        trim: true
    },
    description: {
        type: String,
        default: '',
        trim: true
    },
    color: {
        type: String,
        default: '#087bd4'
    },
    leader: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    deputyLeader: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

const Department = mongoose.model('Department', departmentSchema);

export default Department;
