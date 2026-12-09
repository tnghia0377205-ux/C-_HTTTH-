import transporter from '../config/email.js';

const hasSmtpConfig = () => Boolean(process.env.EMAIL_USER && process.env.EMAIL_APP_PASSWORD);

const wrapTemplate = (heading, bodyHtml) => `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;color:#1e293b">
        <h2 style="color:#087f8c;margin-top:0">${heading}</h2>
        ${bodyHtml}
        <p style="margin-top:24px;color:#475569;font-size:14px">
            Trân trọng,<br />
            <strong>Ban Chủ nhiệm CLB Dấu Chân Tình Nguyện</strong>
        </p>
    </div>
`;

export const sendApprovalEmail = async (email, fullName) => {
    if (!hasSmtpConfig()) {
        throw new Error('Chưa cấu hình EMAIL_USER và EMAIL_APP_PASSWORD trong file .env');
    }

    return await transporter.sendMail({
        from: `"CLB Dấu Chân Tình Nguyện" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: 'Thông báo trúng tuyển thành viên CLB Dấu Chân Tình Nguyện',
        html: wrapTemplate(
            'CHÚC MỪNG BẠN ĐÃ TRỞ THÀNH THÀNH VIÊN!',
            `
            <p>Xin chào <strong>${fullName}</strong>,</p>
            <p>Tài khoản của bạn đã được Ban Chủ nhiệm duyệt chính thức tại hệ thống <strong>CLB Dấu Chân Tình Nguyện</strong>.</p>
            <p>Từ bây giờ, bạn có thể đăng nhập để lấy mã QR điểm danh cá nhân, đăng ký tham gia các sự kiện và theo dõi tiến độ chứng nhận.</p>
            `
        )
    });
};

export const sendPasswordResetOtpEmail = async (email, fullName, otpCode) => {
    if (!hasSmtpConfig()) {
        throw new Error('Chưa cấu hình EMAIL_USER và EMAIL_APP_PASSWORD trong file .env');
    }

    return await transporter.sendMail({
        from: `"CLB Dấu Chân Tình Nguyện" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: 'Mã xác thực OTP khôi phục mật khẩu - CLB Dấu Chân Tình Nguyện',
        html: wrapTemplate(
            'KHÔI PHỤC MẬT KHẨU',
            `
            <p>Xin chào <strong>${fullName}</strong>,</p>
            <p>Bạn vừa yêu cầu đặt lại mật khẩu tài khoản. Mã xác thực OTP của bạn là:</p>
            <div style="font-size:28px;font-weight:bold;letter-spacing:6px;color:#087bd4;background:#f0f9ff;padding:14px 20px;border-radius:10px;text-align:center;margin:16px 0">
                ${otpCode}
            </div>
            <p>Mã có hiệu lực trong vòng <strong>10 phút</strong>. Nếu không phải bạn thực hiện, vui lòng bỏ qua email này.</p>
            `
        )
    });
};

export const sendRecruitmentResultEmail = async ({ email, fullName, status, tempPassword = '', departmentName = '' }) => {
    if (!hasSmtpConfig()) {
        throw new Error('Chưa cấu hình EMAIL_USER và EMAIL_APP_PASSWORD trong file .env');
    }

    const isApproved = status === 'approved';
    const subject = isApproved
        ? 'Chúc mừng bạn trúng tuyển vào CLB Dấu Chân Tình Nguyện'
        : status === 'interviewing'
        ? 'Thư mời phỏng vấn thành viên CLB Dấu Chân Tình Nguyện'
        : 'Thông báo kết quả tuyển thành viên CLB Dấu Chân Tình Nguyện';

    const body = isApproved
        ? `
            <p>Xin chào <strong>${fullName}</strong>,</p>
            <p>Chúc mừng bạn đã trúng tuyển vào CLB Dấu Chân Tình Nguyện${departmentName ? ` (<strong>${departmentName}</strong>)` : ''}!</p>
            ${tempPassword ? `<p>Tài khoản đăng nhập hệ thống của bạn đã được tạo:<br/>Email: <strong>${email}</strong><br/>Mật khẩu tạm: <strong>${tempPassword}</strong><br/><em>Vui lòng đổi mật khẩu ngay sau khi đăng nhập.</em></p>` : ''}
        `
        : status === 'interviewing'
        ? `
            <p>Xin chào <strong>${fullName}</strong>,</p>
            <p>Hồ sơ đăng ký của bạn đã qua vòng xét duyệt sơ bộ. Ban Chủ nhiệm mời bạn tham gia buổi phỏng vấn làm quen với CLB.</p>
        `
        : `
            <p>Xin chào <strong>${fullName}</strong>,</p>
            <p>Cảm ơn bạn đã quan tâm và ứng tuyển vào CLB. Rất tiếc đợt này hồ sơ chưa phù hợp, hẹn gặp bạn trong các chiến dịch sắp tới!</p>
        `;

    return await transporter.sendMail({
        from: `"CLB Dấu Chân Tình Nguyện" <${process.env.EMAIL_USER}>`,
        to: email,
        subject,
        html: wrapTemplate(isApproved ? 'THÔNG BÁO TRÚNG TUYỂN' : 'THÔNG BÁO TUYỂN THÀNH VIÊN', body)
    });
};
