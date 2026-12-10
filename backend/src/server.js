import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import connectDB from './config/database.js';
import authRoutes from './routes/authRoutes.js';
import memberRoutes from './routes/memberRoutes.js';
import departmentRoutes from './routes/departmentRoutes.js';
import recruitmentRoutes from './routes/recruitmentRoutes.js';
import activityRegistrationRoutes from './routes/activityRegistrationRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import certificateRoutes from './routes/certificateRoutes.js';
import postRoutes from './routes/postRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import systemRoutes from './routes/systemRoutes.js';
import financeRoutes from './routes/financeRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import { notFound, errorHandler } from './middlewares/errorMiddleware.js';

const app = express();

const uploadsDirectory = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../uploads'
);

// Header bao mat co ban
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
});

app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true
}));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Cho phep trinh duyet truy cap hinh anh da tai len
app.use('/uploads', express.static(uploadsDirectory));

app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'Backend Quản lý Nhóm Cộng đồng & Sự kiện CLB Dấu Chân Tình Nguyện đang hoạt động',
        database: 'MongoDB'
    });
});

app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'Server hoạt động bình thường',
        database: 'qlclb_db'
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/recruitments', recruitmentRoutes);
app.use('/api/activity-registrations', activityRegistrationRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api', systemRoutes);

app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
    try {
        await connectDB();
        const PORT = process.env.PORT || 5000;
        app.listen(PORT, () => {
            console.log(`BACKEND ĐANG CHẠY: http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('KHÔNG THỂ KHỞI ĐỘNG SERVER:', error.message);
        process.exit(1);
    }
};

startServer();
