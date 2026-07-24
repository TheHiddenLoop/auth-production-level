import { Request, Response } from "express";
import { User } from "../model/user.model";
import bcrypt from "bcrypt";
import configs from "../config/config";
import jwt, { JwtPayload } from "jsonwebtoken";
import { sessionModel } from "../model/session.model";
import { sendEmail } from "../services/email";
import { generateOtp, getOtpHtml } from "../utils/utils";
import { otpModel } from "../model/otp.model";
import { registerSchema, loginSchema, verifyEmailSchema, resendOtpSchema } from "../validations/auth.schema";
import mongoose from "mongoose";

interface AuthJwtPayload extends JwtPayload {
  _id: string;
  sessionId: string;
}

export const register = async (req: Request, res: Response): Promise<any> => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const validation = registerSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const { username, email, password } = validation.data;

    const existingUser = await User.findOne(
      { $or: [{ username }, { email }] },
      null,
      { session }
    );

    if (existingUser) {
      await session.abortTransaction();
      return res.status(409).json({
        success: false,
        message:
          existingUser.email === email
            ? "Email already registered"
            : "Username already taken",
      });
    }

    const hashedPassword = await bcrypt.hash(password, configs.BCRYPT_ROUNDS);

    const user = await User.create([{ username, email, password: hashedPassword }], { session });

    const otp = generateOtp();
    const otpHash = await bcrypt.hash(otp, configs.BCRYPT_ROUNDS);

    await otpModel.deleteMany({ email }, { session });

    await otpModel.create(
      [
        {
          email,
          user: user[0]._id,
          otpHash,
          expiresAt: new Date(Date.now() + configs.OTP_EXPIRY_MINUTES * 60 * 1000),
        },
      ],
      { session }
    );

    await session.commitTransaction();

    try {
      const html = getOtpHtml(otp);
      await sendEmail(email, "Your One-Time Password (OTP)", otp, html);
    } catch (emailError) {
      console.error("Email sending error:", emailError);
    }

    res.status(201).json({
      success: true,
      message: "User registered successfully. Please verify your email with the OTP sent.",
      user: {
        id: user[0]._id,
        username: user[0].username,
        email: user[0].email,
        verified: user[0].verified,
      },
    });
  } catch (error) {
    await session.abortTransaction();
    console.error("[REGISTER ERROR]", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  } finally {
    session.endSession();
  }
};


export const login = async (req: Request, res: Response): Promise<any> => {
  try {
    const validation = loginSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const { email, password } = validation.data;

    const user = await User.findOne({ email });
    console.log(user);
    

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    if (user.accountLockedUntil && user.accountLockedUntil > new Date()) {
      const remainingMinutes = Math.ceil(
        (user.accountLockedUntil.getTime() - Date.now()) / 60000
      );
      return res.status(423).json({
        success: false,
        message: `Account locked. Try again in ${remainingMinutes} minutes.`,
      });
    }

    if (!user.verified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email before logging in",
      });
    }
    
    
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      user.failedLoginAttempts += 1;

      if (user.failedLoginAttempts >= configs.LOGIN_MAX_ATTEMPTS) {
        user.accountLockedUntil = new Date(
          Date.now() + configs.ACCOUNT_LOCKOUT_DURATION_MINUTES * 60 * 1000
        );
      }

      await user.save();

      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
        attemptsRemaining: Math.max(0, configs.LOGIN_MAX_ATTEMPTS - user.failedLoginAttempts),
      });
    }

    const refreshToken = jwt.sign({ _id: user._id }, configs.JWT_SECRET, {
      expiresIn: configs.REFRESH_TOKEN_EXPIRY
    });

    const refreshTokenHash = await bcrypt.hash(refreshToken, configs.BCRYPT_ROUNDS);

    const session = await sessionModel.create({
      user: user._id,
      refreshTokenHash: refreshTokenHash, 
      ip: req.ip || "unknown",
      userAgent: req.headers["user-agent"] || "unknown",
      revoke: false,
    });

    const accessToken = jwt.sign(
      { _id: user._id, sessionId: session._id },
      configs.JWT_SECRET,
      {
        expiresIn: configs.ACCESS_TOKEN_EXPIRY,
      }
    );

    user.failedLoginAttempts = 0;
    user.accountLockedUntil = null;
    user.lastLogin = new Date();
    await user.save();

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: configs.NODE_ENV === "production", 
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: "/",
    });

    res.status(200).json({
      success: true,
      message: "Login successful",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        verified: user.verified,
      },
      token: accessToken,
    });
  } catch (error) {
    console.error("[LOGIN ERROR]", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


export const verifyEmail = async (req: Request, res: Response): Promise<any> => {
  try {
    const validation = verifyEmailSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const { email, otp } = validation.data;

    const otpDoc = await otpModel.findOne({ email });

    if (!otpDoc) {
      return res.status(401).json({
        success: false,
        message: "OTP not found or expired. Please request a new one.",
      });
    }

    if (new Date() > otpDoc.expiresAt) {
      await otpModel.deleteOne({ _id: otpDoc._id });
      return res.status(401).json({
        success: false,
        message: "OTP expired. Please request a new one.",
      });
    }

    if (otpDoc.attempts >= configs.OTP_MAX_ATTEMPTS) {
      await otpModel.deleteOne({ _id: otpDoc._id });
      return res.status(429).json({
        success: false,
        message: "Too many OTP attempts. Please request a new OTP.",
      });
    }

    const isValidOtp = await bcrypt.compare(otp, otpDoc.otpHash);

    if (!isValidOtp) {
      otpDoc.attempts += 1;
      await otpDoc.save();

      return res.status(401).json({
        success: false,
        message: "Invalid OTP",
        attemptsRemaining: configs.OTP_MAX_ATTEMPTS - otpDoc.attempts,
      });
    }

    const user = await User.findByIdAndUpdate(
      otpDoc.user,
      { verified: true },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    await otpModel.deleteMany({ user: otpDoc.user });

    res.status(200).json({
      success: true,
      message: "Email verified successfully",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        verified: user.verified,
      },
    });
  } catch (error) {
    console.error("[VERIFY EMAIL ERROR]", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


export const resendOtp = async (req: Request, res: Response): Promise<any> => {
  try {
    const validation = resendOtpSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const { email } = validation.data;

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(200).json({
        success: true,
        message: "If an account exists with this email, OTP has been sent.",
      });
    }

    await otpModel.deleteMany({ email });

    const otp = generateOtp();
    const otpHash = await bcrypt.hash(otp, configs.BCRYPT_ROUNDS);

    await otpModel.create({
      email,
      user: user._id,
      otpHash,
      expiresAt: new Date(Date.now() + configs.OTP_EXPIRY_MINUTES * 60 * 1000),
    });

    try {
      const html = getOtpHtml(otp);
      await sendEmail(email, "Your New One-Time Password (OTP)", otp, html);
    } catch (emailError) {
      console.error("Email sending error:", emailError);
    }

    res.status(200).json({
      success: true,
      message: "New OTP has been sent to your email.",
    });
  } catch (error) {
    console.error("[RESEND OTP ERROR]", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


export const me = async (req: Request, res: Response): Promise<any> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Missing or invalid authorization header",
      });
    }

    const token = authHeader.slice(7); // Remove "Bearer " prefix

    const decoded = jwt.verify(token, configs.JWT_SECRET) as AuthJwtPayload;

    if (!decoded._id || !decoded.sessionId) {
      return res.status(401).json({
        success: false,
        message: "Invalid token payload",
      });
    }

    const session = await sessionModel.findById(decoded.sessionId);

    if (!session || session.revoke) {
      return res.status(401).json({
        success: false,
        message: "Session has been revoked",
      });
    }

    if (session.user.toString() !== decoded._id) {
      return res.status(401).json({
        success: false,
        message: "Session does not match user",
      });
    }

    const user = await User.findById(decoded._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "User fetched successfully",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        verified: user.verified,
        lastLogin: user.lastLogin,
      },
    });
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({
        success: false,
        message: "Token expired",
      });
    }

    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        success: false,
        message: "Invalid token",
      });
    }

    console.error("[ME ERROR]", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


export const refreshToken = async (req: Request, res: Response): Promise<any> => {
  try {
    const oldRefreshToken = req.cookies.refreshToken;

    if (!oldRefreshToken) {
      return res.status(401).json({
        success: false,
        message: "Refresh token not found",
      });
    }

    let decoded: AuthJwtPayload;
    try {
      decoded = jwt.verify(oldRefreshToken, configs.JWT_SECRET) as AuthJwtPayload;
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired refresh token",
      });
    }

    const oldRefreshTokenHash = await bcrypt.compare(
      oldRefreshToken,
      oldRefreshToken
    ); 

    const oldSession = await sessionModel.findOne({
      user: decoded._id,
      revoke: false,
    });

    if (!oldSession) {
      return res.status(401).json({
        success: false,
        message: "Session invalid or revoked",
      });
    }

    const tokenHashMatches = await bcrypt.compare(
      oldRefreshToken,
      oldSession.refreshTokenHash
    );

    if (!tokenHashMatches) {
      await sessionModel.updateMany(
        { user: decoded._id },
        { revoke: true, revokedAt: new Date() }
      );

      return res.status(401).json({
        success: false,
        message: "Invalid token",
      });
    }

    const newRefreshToken = jwt.sign({ _id: decoded._id }, configs.JWT_SECRET, {
      expiresIn: configs.REFRESH_TOKEN_EXPIRY,
      algorithm: configs.JWT_ALGORITHM,
    });

    const newRefreshTokenHash = await bcrypt.hash(newRefreshToken, configs.BCRYPT_ROUNDS);

    const newSession = await sessionModel.create({
      user: decoded._id,
      refreshTokenHash: newRefreshTokenHash,
      ip: req.ip || "unknown",
      userAgent: req.headers["user-agent"] || "unknown",
      revoke: false,
    });

    oldSession.revoke = true;
    oldSession.revokedAt = new Date();
    await oldSession.save();

    const newAccessToken = jwt.sign(
      { _id: decoded._id, sessionId: newSession._id },
      configs.JWT_SECRET,
      {
        expiresIn: configs.ACCESS_TOKEN_EXPIRY,
        algorithm: configs.JWT_ALGORITHM,
      }
    );

    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: configs.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/",
    });

    res.status(200).json({
      success: true,
      message: "Token refreshed successfully",
      token: newAccessToken,
    });
  } catch (error) {
    console.error("[REFRESH TOKEN ERROR]", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


export const logout = async (req: Request, res: Response): Promise<any> => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      res.clearCookie("refreshToken", { httpOnly: true, secure: true, sameSite: "strict", path: "/" });
      return res.status(200).json({
        success: true,
        message: "Logged out successfully",
      });
    }

    const decoded = jwt.verify(refreshToken, configs.JWT_SECRET) as AuthJwtPayload;

    const refreshTokenHash = await bcrypt.hash(refreshToken, configs.BCRYPT_ROUNDS);

    await sessionModel.findOneAndUpdate(
      { user: decoded._id, revoke: false },
      { revoke: true, revokedAt: new Date() }
    );

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: configs.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
    });

    res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error("[LOGOUT ERROR]", error);

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: configs.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
    });

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


export const logoutAll = async (req: Request, res: Response): Promise<any> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Missing authorization header",
      });
    }

    const token = authHeader.slice(7);
    const decoded = jwt.verify(token, configs.JWT_SECRET) as AuthJwtPayload;

    const result = await sessionModel.updateMany(
      { user: decoded._id },
      { revoke: true, revokedAt: new Date() }
    );

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: configs.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
    });

    res.status(200).json({
      success: true,
      message: `Logged out from all ${result.modifiedCount} devices`,
    });
  } catch (error) {
    console.error("[LOGOUT ALL ERROR]", error);

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: configs.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
    });

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
