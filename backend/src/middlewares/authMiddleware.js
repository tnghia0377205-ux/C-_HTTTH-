import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const protect = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'Vui lòng đăng nhập để tiếp tục.'
            });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Truy van DB de chan ngay lap tuc neu tai khoan vua bi khoa hoac xoa
        const currentUser = await User.findById(decoded.id)
            .select('_id fullName email role status department clubPosition qrCode')
            .lean();

        if (!currentUser) {
            return res.status(401).json({
                success: false,
                message: 'Tài khoản không còn tồn tại.'
            });
        }

        if (currentUser.status !== 'active') {
            return res.status(403).json({
                success: false,
                message: currentUser.status === 'pending'
                    ? 'Tài khoản đang chờ Ban Chủ nhiệm duyệt.'
                    : 'Tài khoản của bạn đã bị khóa.'
            });
        }

        req.user = {
            id: String(currentUser._id),
            fullName: currentUser.fullName,
            email: currentUser.email,
            role: currentUser.role,
            department: currentUser.department ? String(currentUser.department) : null,
            clubPosition: currentUser.clubPosition
        };

        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.'
        });
    }
};

export const adminOnly = (req, res, next) => {
    if (req.user?.role !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Bạn không có quyền quản trị để thực hiện thao tác này.'
        });
    }

    next();
};
