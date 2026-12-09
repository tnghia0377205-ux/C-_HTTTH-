import express from 'express';
import {
    getPublicPosts,
    getPosts,
    getPostById,
    createPost,
    updatePost,
    deletePost,
    toggleLikePost,
    addCommentPost,
    deleteCommentPost
} from '../controllers/postController.js';
import { protect, adminOnly } from '../middlewares/authMiddleware.js';
import { adminOrLeader } from '../middlewares/roleMiddleware.js';
import { uploadPostImages } from '../middlewares/postUpload.js';

const router = express.Router();

// Ban tin cong khai cho Portal khach tham quan
router.get('/public', getPublicPosts);

router.use(protect);

router.get('/', getPosts);
router.get('/:id', getPostById);
router.post('/:id/like', toggleLikePost);
router.post('/:id/comments', addCommentPost);
router.delete('/:id/comments/:commentId', deleteCommentPost);

router.post('/', adminOrLeader, uploadPostImages, createPost);
router.put('/:id', adminOrLeader, uploadPostImages, updatePost);
router.delete('/:id', adminOnly, deletePost);

export default router;
