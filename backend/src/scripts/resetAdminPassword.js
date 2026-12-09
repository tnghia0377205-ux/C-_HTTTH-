import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import connectDB from "../config/database.js";
import User from "../models/User.js";

const resetAdminPassword = async () => {
    try {
        const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
        const password = process.env.ADMIN_PASSWORD;

        if (!email || !password) {
            throw new Error("Thieu ADMIN_EMAIL hoac ADMIN_PASSWORD trong file .env");
        }

        if (password.length < 8) {
            throw new Error("Mat khau phai co it nhat 8 ky tu");
        }

        await connectDB();

        const admin = await User.findOne({ email });

        if (!admin) {
            throw new Error("Khong tim thay tai khoan Admin: " + email);
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        admin.password = hashedPassword;
        admin.role = "admin";
        admin.status = "active";

        await admin.save();

        console.log("================================");
        console.log("DAT LAI MAT KHAU ADMIN THANH CONG");
        console.log("Email:", admin.email);
        console.log("Quyen:", admin.role);
        console.log("Trang thai:", admin.status);
        console.log("================================");

    } catch (error) {
        console.error("LOI:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

resetAdminPassword();
