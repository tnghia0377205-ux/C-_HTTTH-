import mongoose from "mongoose";

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("================================");
        console.log("KET NOI MONGODB THANH CONG");
        console.log("DATABASE: qlclb_db");
        console.log("================================");

    } catch (error) {
        console.error("LOI KET NOI MONGODB:", error.message);
        process.exit(1);
    }
};

export default connectDB;