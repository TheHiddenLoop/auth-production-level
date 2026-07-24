import rateLimit from "express-rate-limit";

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5, 
  message: {
    success: false,
    message: "Too many login attempts. Please try again after 15 minutes.",
  },
  standardHeaders: false, 
  skip: (req) => process.env.NODE_ENV !== "production", 
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: "Too many login attempts. Please try again after 15 minutes.",
    });
  },
});

export const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, 
  message: {
    success: false,
    message: "Too many registration attempts. Please try again after 1 hour.",
  },
  standardHeaders: false,
  skip: (req) => process.env.NODE_ENV !== "production",
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: "Too many registration attempts. Please try again after 1 hour.",
    });
  },
});

export const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  keyGenerator: (req) => req.body.email || req.ip,
  message: {
    success: false,
    message: "Too many OTP verification attempts. Please request a new OTP.",
  },
  standardHeaders: false,
  skip: (req) => process.env.NODE_ENV !== "production",
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: "Too many OTP verification attempts. Please request a new OTP.",
    });
  },
});

export const otpResendLimiter = rateLimit({
  windowMs: 60 * 1000, // 60 seconds
  max: 1, 
  keyGenerator: (req) => req.body.email || req.ip,
  message: {
    success: false,
    message: "OTP resend limit reached. Please wait before requesting another OTP.",
  },
  standardHeaders: false,
  skip: (req) => process.env.NODE_ENV !== "production",
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: "OTP resend limit reached. Please wait before requesting another OTP.",
    });
  },
});

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 100, 
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
  standardHeaders: false,
  skip: (req) => process.env.NODE_ENV !== "production",
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: "Too many requests. Please try again later.",
    });
  },
});
