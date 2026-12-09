export const authorize = (...allowedRoles) => (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
        return res.status(403).json({
            success: false,
            message: 'Bạn không có quyền truy cập chức năng này.'
        });
    }
    next();
};

export const adminOrLeader = authorize('admin', 'board_leader');

// Gioi han tan suat don gian trong bo nho cho các endpoint nhạy cảm (login, forgot-password)
const buckets = new Map();

export const createRateLimiter = ({ windowMs = 15 * 60 * 1000, max = 25, message = 'Quá nhiều yêu cầu, vui lòng thử lại sau.' } = {}) => {
    return (req, res, next) => {
        const key = `${req.ip || 'unknown'}:${req.baseUrl}${req.path}`;
        const now = Date.now();
        const entry = buckets.get(key);

        if (!entry || now > entry.resetAt) {
            buckets.set(key, { count: 1, resetAt: now + windowMs });
            return next();
        }

        if (entry.count >= max) {
            return res.status(429).json({
                success: false,
                message
            });
        }

        entry.count += 1;
        next();
    };
};
