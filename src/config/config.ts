import dotenv from "dotenv";
import type { SignOptions } from "jsonwebtoken";

dotenv.config();

const requiredEnvVars = [
  "MONGO_URL",
  "JWT_SECRET",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_REFRESH_TOKEN",
  "GOOGLE_CLIENT_USER",
];

const missingEnvVars = requiredEnvVars.filter((envVar) => !process.env[envVar]);

if (missingEnvVars.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missingEnvVars.join(", ")}`
  );
}

if (process.env.JWT_SECRET!.length < 32) {
  console.warn(
    "⚠️  JWT_SECRET is too short. Recommend 32+ characters for security."
  );
}

const configs = {
  MONGO_URL: process.env.MONGO_URL!,

  JWT_SECRET: process.env.JWT_SECRET!,
  JWT_ALGORITHM: "HS256" as SignOptions["algorithm"],
  ACCESS_TOKEN_EXPIRY: "15m" as SignOptions["expiresIn"],
  REFRESH_TOKEN_EXPIRY: "7d" as SignOptions["expiresIn"],

  BCRYPT_ROUNDS: parseInt(process.env.BCRYPT_ROUNDS || "12", 10),

  OTP_EXPIRY_MINUTES: parseInt(process.env.OTP_EXPIRY_MINUTES || "10", 10),
  OTP_LENGTH: 6,
  OTP_MAX_ATTEMPTS: 5,

  LOGIN_MAX_ATTEMPTS: 5,
  ACCOUNT_LOCKOUT_DURATION_MINUTES: 15,

  RATE_LIMIT_WINDOW_MS: parseInt(
    process.env.RATE_LIMIT_WINDOW_MS || String(15 * 60 * 1000),
    10
  ),
  RATE_LIMIT_MAX_REQUESTS: parseInt(
    process.env.RATE_LIMIT_MAX_REQUESTS || "5",
    10
  ),

  GOOGLE_CLIENT_USER: process.env.GOOGLE_CLIENT_USER!,
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID!,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET!,
  GOOGLE_REFRESH_TOKEN: process.env.GOOGLE_REFRESH_TOKEN!,

  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: parseInt(process.env.PORT || "3000", 10),
  FRONTEND_URL: process.env.FRONTEND_URL,
};

export default configs;