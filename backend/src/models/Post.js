import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    authorName: {
        type: String,
        required: true,
        trim: true
    },
    content: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
}, { _id: true });

const postSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Vui lòng nhập tiêu đề bài viết.'],
        trim: true,
        maxlength: 200
    },
    content: {
        type: String,
        required: [true, 'Vui lòng nhập nội dung bài viết.'],
        trim: true
    },
    category: {
        type: String,
        enum: ['Tin tức', 'Hoạt động', 'Tuyển thành viên', 'Thông báo'],
        default: 'Tin tức'
    },
    isPinned: {
        type: Boolean,
        default: false
    },
    isPublic: {
        type: Boolean,
        default: true
    },
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    images: {
        type: [String],
        default: [],
        validate: {
            validator: (images) => images.length <= 5,
            message: 'Mỗi bài viết chỉ được có tối đa 5 ảnh.'
        }
    },
    likes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    comments: {
        type: [commentSchema],
        default: []
    }
}, {
    timestamps: true
});

postSchema.index({ isPinned: -1, createdAt: -1 });

const Post = mongoose.model('Post', postSchema);

export default Post;
