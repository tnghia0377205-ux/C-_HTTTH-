export const sendSuccess = (res, status = 200, payload = {}) => {
    return res.status(status).json({
        success: true,
        ...payload
    });
};

export const sendError = (res, status = 400, message = 'Yêu cầu không hợp lệ.') => {
    return res.status(status).json({
        success: false,
        message
    });
};
