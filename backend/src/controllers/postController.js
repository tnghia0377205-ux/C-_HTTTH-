import Post from '../models/Post.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { recordAudit } from '../services/auditService.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(currentDir, '../../uploads/posts');

const getUploadedPaths = (req) =>
    (req.files || []).map((file) => `/uploads/posts/${file.filename}`);

const removeImageFiles = async (imagePaths = []) => {
    for (const imagePath of imagePaths) {
        const filename = path.basename(imagePath);
        if (filename !== imagePath.replace('/uploads/posts/', '')) continue;

        try {
            await fs.unlink(path.join(uploadDir, filename));
        } catch (error) {
            if (error.code !== 'ENOENT') {
                console.error('Không thể xóa ảnh:', error.message);
            }
        }
    }
};

const removeNewUploads = async (req) => {
    await removeImageFiles(getUploadedPaths(req));
};

const populatePost = (query) =>
    query.populate('author', 'fullName email clubPosition');

export const getPublicPosts = async (req, res) => {
    try {
        const posts = await populatePost(
            Post.find({ isPublic: { $ne: false } }).sort({ isPinned: -1, createdAt: -1 }).limit(12)
        );
        return res.json({ success: true, data: posts });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Không thể tải bản tin công khai.' });
    }
};

export const getPosts = async (req, res) => {
    try {
        const { category = '', keyword = '' } = req.query;
        const filter = {};
        if (category) filter.category = category;
        if (keyword.trim()) {
            filter.$or = [
                { title: { $regex: keyword.trim(), $options: 'i' } },
                { content: { $regex: keyword.trim(), $options: 'i' } }
            ];
        }

        const posts = await populatePost(
            Post.find(filter).sort({ isPinned: -1, createdAt: -1 })
        );

        return res.json({ success: true, data: posts });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Không thể tải danh sách bài viết.' });
    }
};

export const getPostById = async (req, res) => {
    try {
        const post = await populatePost(Post.findById(req.params.id));
        if (!post) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết.' });
        }
        return res.json({ success: true, data: post });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Không thể tải bài viết.' });
    }
};

export const createPost = async (req, res) => {
    try {
        const { title, content, category = 'Tin tức', isPinned = false, isPublic = true } = req.body;
        if (!title?.trim() || !content?.trim()) {
            await removeNewUploads(req);
            return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ tiêu đề và nội dung.' });
        }

        const post = await Post.create({
            title: title.trim(),
            content: content.trim(),
            category,
            isPinned: String(isPinned) === 'true' || isPinned === true,
            isPublic: String(isPublic) !== 'false',
            author: req.user.id,
            images: getUploadedPaths(req)
        });

        const result = await populatePost(Post.findById(post._id));
        await recordAudit({
            req,
            action: 'CREATE_POST',
            targetType: 'Post',
            targetId: post._id,
            details: `Đăng bài viết "${post.title}"`
        });

        return res.status(201).json({
            success: true,
            message: 'Đăng bài viết thành công.',
            data: result
        });
    } catch (error) {
        await removeNewUploads(req);
        return res.status(500).json({
            success: false,
            message: 'Không thể đăng bài viết.',
            error: error.message
        });
    }
};

export const updatePost = async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) {
            await removeNewUploads(req);
            return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết.' });
        }

        const { title, content, category, isPinned, isPublic } = req.body;
        if (!title?.trim() || !content?.trim()) {
            await removeNewUploads(req);
            return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ tiêu đề và nội dung.' });
        }

        let keepImages = post.images;
        if (req.body.keepImages !== undefined) {
            try {
                keepImages = JSON.parse(req.body.keepImages);
            } catch {
                await removeNewUploads(req);
                return res.status(400).json({ success: false, message: 'Danh sách ảnh giữ lại không hợp lệ.' });
            }
        }

        if (!Array.isArray(keepImages) || !keepImages.every((img) => typeof img === 'string' && post.images.includes(img))) {
            await removeNewUploads(req);
            return res.status(400).json({ success: false, message: 'Danh sách ảnh không hợp lệ.' });
        }

        const newImages = getUploadedPaths(req);
        const finalImages = [...keepImages, ...newImages];
        if (finalImages.length > 5) {
            await removeNewUploads(req);
            return res.status(400).json({ success: false, message: 'Mỗi bài viết chỉ được có tối đa 5 ảnh.' });
        }

        const oldImages = post.images.filter((img) => !keepImages.includes(img));
        post.title = title.trim();
        post.content = content.trim();
        if (category) post.category = category;
        if (isPinned !== undefined) post.isPinned = String(isPinned) === 'true' || isPinned === true;
        if (isPublic !== undefined) post.isPublic = String(isPublic) !== 'false';
        post.images = finalImages;

        await post.save();
        await removeImageFiles(oldImages);

        const result = await populatePost(Post.findById(post._id));
        await recordAudit({
            req,
            action: 'UPDATE_POST',
            targetType: 'Post',
            targetId: post._id,
            details: `Cập nhật bài viết "${post.title}"`
        });

        return res.json({
            success: true,
            message: 'Cập nhật bài viết thành công.',
            data: result
        });
    } catch (error) {
        await removeNewUploads(req);
        return res.status(500).json({
            success: false,
            message: 'Không thể cập nhật bài viết.',
            error: error.message
        });
    }
};

export const deletePost = async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết.' });
        }

        await Post.findByIdAndDelete(req.params.id);
        await removeImageFiles(post.images);

        await recordAudit({
            req,
            action: 'DELETE_POST',
            targetType: 'Post',
            targetId: req.params.id,
            details: `Xóa bài viết "${post.title}"`
        });

        return res.json({ success: true, message: 'Đã xóa bài viết và các hình ảnh liên quan.' });
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Không thể xóa bài viết.' });
    }
};

export const toggleLikePost = async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết.' });
        }

        const userIdStr = String(req.user.id);
        const idx = post.likes.findIndex((id) => String(id) === userIdStr);
        if (idx >= 0) {
            post.likes.splice(idx, 1);
        } else {
            post.likes.push(req.user.id);
        }

        await post.save();
        const result = await populatePost(Post.findById(post._id));
        return res.json({ success: true, data: result });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const addCommentPost = async (req, res) => {
    try {
        const content = String(req.body?.content || '').trim();
        if (!content) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập nội dung bình luận.' });
        }

        const post = await Post.findById(req.params.id);
        if (!post) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết.' });
        }

        post.comments.push({
            user: req.user.id,
            authorName: req.user.fullName || 'Thành viên CLB',
            content
        });
        await post.save();

        const result = await populatePost(Post.findById(post._id));
        return res.status(201).json({ success: true, data: result });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const deleteCommentPost = async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết.' });
        }

        const comment = post.comments.id(req.params.commentId);
        if (!comment) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy bình luận.' });
        }

        if (req.user.role !== 'admin' && String(comment.user) !== String(req.user.id)) {
            return res.status(403).json({ success: false, message: 'Không có quyền xóa bình luận này.' });
        }

        comment.deleteOne();
        await post.save();

        const result = await populatePost(Post.findById(post._id));
        return res.json({ success: true, data: result });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
