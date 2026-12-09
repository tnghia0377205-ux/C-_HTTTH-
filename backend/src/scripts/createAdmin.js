
import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import connectDB from "../config/database.js";
import User from "../models/User.js";

const createAdmin = async () => {
    try {
        const fullName = process.env.ADMIN_NAME;
        const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
        const password = process.env.ADMIN_PASSWORD;

        if (!fullName || !email || !password) {
            throw new Error("Thieu ADMIN_NAME, ADMIN_EMAIL hoac ADMIN_PASSWORD trong file .env");
        }

        if (password.length < 8) {
            throw new Error("Mat khau Admin phai co it nhat 8 ky tu");
        }

        await connectDB();

        const existingAdmin = await User.findOne({ email });

        if (existingAdmin) {
            console.log("Tai khoan voi email nay da ton tai.");
            console.log("Khong thay doi thong tin tai khoan hien tai.");
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const admin = await User.create({
            fullName,
            email,
            password: hashedPassword,
            role: "admin",
            status: "active"
        });

        console.log("TAO TAI KHOAN ADMIN THANH CONG!");
        console.log("Email:", admin.email);
        console.log("Quyen:", admin.role);
        console.log("Trang thai:", admin.status);

    } catch (error) {
        console.error("LOI TAO ADMIN:", error.message);
    } finally {
        await mongoose.disconnect();
    }
};

createAdmin();
