import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import connectDB from '../config/database.js';
import Department from '../models/Department.js';
import User from '../models/User.js';
import Activity from '../models/Activity.js';
import Post from '../models/Post.js';

const seedDemo = async () => {
    try {
        await connectDB();

        // 1. Tao cac Ban chuyen mon mau neu chua co
        const defaultDepts = [
            { name: 'Ban Truyền thông & Sự kiện', code: 'BAN_TT', color: '#087bd4', description: 'Thiết kế ấn phẩm, truyền thông và điều phối sự kiện CLB' },
            { name: 'Ban Hậu cần & Tài chính', code: 'BAN_HC', color: '#087f8c', description: 'Chuẩn bị vật tư, kinh phí và hỗ trợ hậu cần các chiến dịch' },
            { name: 'Ban Chuyên môn Tình nguyện', code: 'BAN_TN', color: '#10b981', description: 'Lên kế hoạch các hoạt động thiện nguyện và cộng đồng' },
            { name: 'Ban Nhân sự & Đối ngoại', code: 'BAN_NS', color: '#6366f1', description: 'Tuyển thành viên, kết nối đối tác và lưu trữ hồ sơ' }
        ];

        const depts = [];
        for (const item of defaultDepts) {
            let dept = await Department.findOne({ code: item.code });
            if (!dept) dept = await Department.create(item);
            depts.push(dept);
        }

        // 2. Tao Admin & Thanh vien mau neu chua co
        const demoPass = await bcrypt.hash('Clb@2026', 10);
        let admin = await User.findOne({ email: 'admin@dauchatinhnguyen.vn' });
        if (!admin) {
            admin = await User.create({
                fullName: 'Ban Chủ nhiệm CLB',
                email: 'admin@dauchatinhnguyen.vn',
                password: demoPass,
                role: 'admin',
                status: 'active',
                clubPosition: 'Ban Chủ nhiệm',
                approvedAt: new Date()
            });
        }

        let leader = await User.findOne({ email: 'truongban@dauchatinhnguyen.vn' });
        if (!leader) {
            leader = await User.create({
                fullName: 'Nguyễn Minh Quân',
                email: 'truongban@dauchatinhnguyen.vn',
                password: demoPass,
                role: 'board_leader',
                status: 'active',
                department: depts[0]._id,
                clubPosition: 'Trưởng ban',
                studentId: '4651050001',
                faculty: 'Khoa CNTT',
                approvedAt: new Date()
            });
            depts[0].leader = leader._id;
            await depts[0].save();
        }

        let member = await User.findOne({ email: 'thanhvien@dauchatinhnguyen.vn' });
        if (!member) {
            member = await User.create({
                fullName: 'Trần Thị Thu Hà',
                email: 'thanhvien@dauchatinhnguyen.vn',
                password: demoPass,
                role: 'member',
                status: 'active',
                department: depts[2]._id,
                clubPosition: 'Thành viên chính thức',
                studentId: '4651050120',
                faculty: 'Khoa Sư phạm',
                approvedAt: new Date()
            });
        }

        // 3. Tao Su kien mau neu chua co
        const actCount = await Activity.countDocuments();
        if (actCount === 0) {
            const now = Date.now();
            await Activity.create([
                {
                    title: 'Chiến dịch Chủ nhật Xanh - Làm sạch bãi biển Quy Nhơn',
                    description: 'Thu gom rác thải nhựa và tuyên truyền bảo vệ môi trường biển cùng sinh viên toàn trường.',
                    category: 'Tình nguyện',
                    location: 'Công viên Xuân Diệu, Quy Nhơn',
                    organizerDepartment: depts[2]._id,
                    maxParticipants: 60,
                    points: 10,
                    startTime: new Date(now + 3 * 24 * 60 * 60 * 1000),
                    endTime: new Date(now + 3 * 24 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000),
                    createdBy: admin._id
                },
                {
                    title: 'Tập huấn Kỹ năng Tổ chức Sự kiện & Truyền thông CLB',
                    description: 'Trang bị kỹ năng lập kế hoạch, chụp ảnh và viết bài truyền thông cho cộng tác viên mới.',
                    category: 'Tập huấn',
                    location: 'Hội trường A2 - Trường ĐH Quy Nhơn',
                    organizerDepartment: depts[0]._id,
                    maxParticipants: 40,
                    points: 5,
                    startTime: new Date(now + 7 * 24 * 60 * 60 * 1000),
                    endTime: new Date(now + 7 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000),
                    createdBy: leader._id
                }
            ]);
        }

        // 4. Tao Bai viet mau neu chua co
        const postCount = await Post.countDocuments();
        if (postCount === 0) {
            await Post.create({
                title: 'Thông báo Tuyển Cộng tác viên & Thành viên mới Đợt 1/2026',
                content: 'CLB Dấu Chân Tình Nguyện chính thức mở đơn đăng ký cho các bạn sinh viên yêu thích hoạt động cộng đồng và tổ chức sự kiện. Hãy truy cập Cổng thông tin Portal để nộp đơn trực tuyến!',
                category: 'Tuyển thành viên',
                isPinned: true,
                isPublic: true,
                author: admin._id
            });
        }

        console.log('Seed du lieu mau thanh cong!');
    } catch (err) {
        console.error('Seed error:', err.message);
    } finally {
        await mongoose.disconnect();
    }
};

seedDemo();
