import express from "express";
import dotenv from "dotenv";
import authRouter from "./routes/auth.route.js";
import cors from "cors";
import cookieParser from "cookie-parser";
import accountRoute from "./routes/account.routes.js";
import transactionRoute from "./routes/transaction.route.js";
import connectToDB from "./db/db.js";

dotenv.config();

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

const allowedOrigins = [
  "http://localhost:3000",
  process.env.FRONTEND_URL,
].filter((origin): origin is string => Boolean(origin));

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);
// MongoDB connection middleware
app.use(async (_req, res, next): Promise<void> => {
  try {
    await connectToDB();
    next();
  } catch (error) {
    console.error("MongoDB connection failed:", error);

    res.status(503).json({
      message: "Database temporarily unavailable.",
    });
  }
});

app.use("/api/auth", authRouter);
app.use("/api/account", accountRoute);
app.use("/api/transaction", transactionRoute);

export default app;
