# HỆ THỐNG QUẢN LÝ NHÓM CỘNG ĐỒNG VÀ SỰ KIỆN CLB SINH VIÊN
**(CLB Dấu Chân Tình Nguyện)**

## 1. Giới thiệu
Hệ thống Web quản lý toàn diện cho câu lạc bộ sinh viên và nhóm cộng đồng tình nguyện: quản lý cơ cấu Ban/Nhóm chuyên môn, thành viên, tuyển cộng tác viên trực tuyến, sự kiện/hoạt động, điểm danh QR & điểm danh bù, tính điểm CTXH/chứng nhận có mã QR xác thực, bảng tin tương tác cộng đồng, thống kê Dashboard và nhật ký kiểm toán.

## 2. Công nghệ
- **Frontend:** ReactJS 18.3, Vite 6, React Router v7, Recharts, Html5-Qrcode, XLSX, Axios
- **Backend:** Node.js, Express 4.21, MongoDB & Mongoose 8, JWT, Bcryptjs, Multer, Nodemailer, QRCode

## 3. Cấu trúc & Chức năng chính
- **Phân quyền 3 vai trò:** `admin` (Ban Chủ nhiệm), `board_leader` (Trưởng ban / Điều phối), `member` (Thành viên CLB)
- **Quản lý Ban / Nhóm cộng đồng (`/departments`):** Tạo/sửa/xóa Ban, gắn Trưởng ban/Phó ban, điều phối thành viên
- **Quản lý Thành viên & Duyệt đăng ký (`/members`, `/members/pending`, `/my-qr`):** Duyệt tài khoản gửi email tự động, mã QR định danh cá nhân, khóa/mở khóa, xóa sạch tham chiếu
- **Cổng thông tin công khai & Tuyển CTV (`/portal`, `/recruitment`):** Trang giới thiệu, sự kiện mở, tra cứu chứng nhận và nộp đơn ứng tuyển trực tuyến
- **Sự kiện, Điểm danh QR & Tự Check-in (`/activities`, `/activities/:id`, `/attendance`):** Giới hạn sĩ số, đối chiếu đăng ký – điểm danh, quét QR cá nhân, điểm danh thủ công bù và mã QR sự kiện
- **Chứng nhận & In PDF (`/certificates`):** Aggregation tối ưu không N+1, xét theo ngày gia nhập, in giấy chứng nhận có QR xác thực công khai
- **Cộng đồng, Thông báo & Bảo mật (`/posts`, `/settings`, `/forgot-password`):** Thích/bình luận bài viết, chuông thông báo, khôi phục mật khẩu OTP Email, đổi mật khẩu, `AuditLog` thao tác

## 4. Cài đặt & Khởi chạy
1. Tạo `backend/.env` từ `backend/.env.example` và `frontend/.env` từ `frontend/.env.example`.
2. Cài đặt thư viện ở cả `backend`, `frontend` và thư mục gốc (`npm install`).
3. Nạp dữ liệu mẫu (Ban, Tài khoản mẫu, Sự kiện, Tin tức):
```bash
npm run seed:demo --prefix backend
```
4. Chạy đồng thời Frontend & Backend từ thư mục gốc:
```bash
npm run dev
```
