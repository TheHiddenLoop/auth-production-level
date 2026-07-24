import mongoose from "mongoose";
import configs from "./config";

export async function connectDB() {
    try {
        await mongoose.connect(configs.MONGO_URL);
        console.log("MongoDB Connected");
    } catch (error) {
        console.log("MongoDB Connection Error", error);
        process.exit(1);
    }
}