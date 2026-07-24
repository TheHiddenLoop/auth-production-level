import { Router } from "express";
import * as authController from "../controllers/auth.controller";
import {
  registerLimiter,
  loginLimiter,
  otpVerifyLimiter,
  otpResendLimiter,
} from "../middleware/rateLimiter";

export const authRouter = Router();

authRouter.post("/register", registerLimiter, authController.register);

authRouter.post("/login", loginLimiter, authController.login);

authRouter.post("/verify-email", otpVerifyLimiter, authController.verifyEmail);

authRouter.post("/resend-otp", otpResendLimiter, authController.resendOtp);

authRouter.get("/me", authController.me);

authRouter.post("/refresh-token", authController.refreshToken);

authRouter.post("/logout", authController.logout);

authRouter.post("/logout-all", authController.logoutAll);
