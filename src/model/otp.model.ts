import mongoose from "mongoose";

const otpSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
      lowercase: true,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: [true, "User is required"],
    },
    otpHash: {
      type: String,
      required: [true, "OTP hash is required"],
    },
    attempts: {
      type: Number,
      default: 0,
      max: [5, "Too many OTP attempts. Please request a new OTP."],
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 10 * 60 * 1000), // 10 minutes from now
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export const otpModel = mongoose.model("otps", otpSchema);
