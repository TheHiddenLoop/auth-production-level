import express from "express";
import dotenv from "dotenv";
import morgan from "morgan";
import helmet from "helmet";
import cors from "cors";
import { authRouter } from "./routes/auth.routes";
import cookieParser from "cookie-parser";
import configs from "./config/config";

dotenv.config();

const app = express();


app.use(helmet());

app.use(
  helmet.hsts({
    maxAge: 31536000, 
    includeSubDomains: true,
    preload: true,
  })
);

app.use(
  cors({
    origin: configs.FRONTEND_URL,
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"],
    maxAge: 3600,
  })
);

app.use(express.json());

app.use(cookieParser());

app.use(morgan("dev"));


app.use("/api/auth", authRouter);


app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
    environment: configs.NODE_ENV,
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});



export default app;
