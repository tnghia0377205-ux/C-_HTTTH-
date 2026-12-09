import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { randomUUID } from 'crypto';
import { fileURLToPath } from 'url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(currentDir, '../../uploads/posts');

fs.mkdirSync(uploadDir, { recursive: true });

const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();
        cb(null, `${randomUUID()}${extension}`);
    }
});

const upload = multer({
    storage,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 5
    },
    fileFilter: (req, file, cb) => {
        if (!allowedTypes.includes(file.mimetype)) {
            return cb(new Error('Chỉ được tải ảnh JPG, JPEG, PNG hoặc WEBP.'));
        }
        cb(null, true);
    }
});

export const uploadPostImages = (req, res, next) => {
    upload.array('images', 5)(req, res, (error) => {
        if (error) {
            if (req.files?.length) {
                req.files.forEach(file => {
                    fs.unlink(file.path, () => {});
                });
            }

            if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).json({
                    success: false,
                    message: 'Mỗi ảnh không được vượt quá 5 MB.'
                });
            }

            if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_COUNT') {
                return res.status(400).json({
                    success: false,
                    message: 'Mỗi bài viết chỉ được tải tối đa 5 ảnh.'
                });
            }

            return res.status(400).json({
                success: false,
                message: error.message || 'Không thể tải ảnh lên.'
            });
        }

        next();
    });
};
