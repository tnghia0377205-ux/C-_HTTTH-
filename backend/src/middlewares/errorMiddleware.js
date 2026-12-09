export const notFound = (req, res) => {
    res.status(404).json({
        success: false,
        message: `Không tìm thấy đường dẫn ${req.originalUrl}`
    });
};

export const errorHandler = (err, req, res, next) => {
    console.error('SERVER ERROR:', err);

    if (res.headersSent) {
        return next(err);
    }

    if (err?.name === 'ValidationError') {
        const details = Object.values(err.errors || {}).map(e => e.message).join('; ');
        return res.status(400).json({
            success: false,
            message: details || 'Dữ liệu đầu vào không hợp lệ.'
        });
    }

    if (err?.name === 'CastError') {
        return res.status(400).json({
            success: false,
            message: 'Mã định danh (ID) không đúng định dạng.'
        });
    }

    if (err?.code === 11000) {
        return res.status(409).json({
            success: false,
            message: 'Dữ liệu đã tồn tại trong hệ thống (trùng khóa duy nhất).'
        });
    }

    const status = err?.statusCode || 500;
    res.status(status).json({
        success: false,
        message: err?.message || 'Lỗi máy chủ nội bộ.'
    });
};
