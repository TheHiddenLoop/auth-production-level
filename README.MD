# 🔐 Secure Authentication Backend

Production-ready authentication backend built with **Express.js, TypeScript, and MongoDB** with modern security practices.

## 🚀 Features

- User Registration & Login
- Email Verification with OTP
- JWT Access & Refresh Token Authentication
- Session-based Authentication
- Refresh Token Rotation
- Logout & Logout All Devices
- Secure Cookie Authentication

## 🔒 Security Features

- bcrypt password hashing
- SHA256 hashed OTP & Refresh Tokens
- OTP expiration with TTL index
- Single active OTP per user
- OTP resend cooldown
- OTP attempt limit
- Refresh token reuse detection
- Session validation on protected routes
- Rate limiting (Login, Register, OTP)
- Account lockout protection
- Helmet security headers
- Zod request validation
- Production-ready cookie configuration

## 🏗️ Architecture

```
src
├── controllers
├── services
├── repositories
├── models
├── middleware
├── validators
├── routes
├── config
└── utils
```

## 🛠️ Tech Stack

- Node.js
- Express.js
- TypeScript
- MongoDB
- Mongoose
- JWT
- bcrypt
- Zod
- Helmet

## ⚙️ Environment Variables

```env
# Server
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:5173

# Database
MONGO_URL=mongodb://localhost:27017/your_database_name

# JWT
JWT_SECRET=your_super_secret_jwt_key_at_least_32_characters_long
BCRYPT_ROUNDS=12

# OTP
OTP_EXPIRY_MINUTES=10

# Rate Limit
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=5

# Google OAuth / Gmail
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REFRESH_TOKEN=your_google_refresh_token
GOOGLE_CLIENT_USER=your_google_email@gmail.com
```

## 📌 API Routes

```
POST /api/auth/register
POST /api/auth/verify-email
POST /api/auth/login
POST /api/auth/refresh
POST /api/auth/logout
POST /api/auth/logout-all
```

## 🔮 Future Improvements

- Redis rate limiting
- Password reset flow
- Audit logs
- Device tracking
- Suspicious login detection

---

Built with ❤️ using Express.js + TypeScript + MongoDB