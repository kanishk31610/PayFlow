import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import "dotenv/config";
import prisma from "./database/prisma.js";
import authRoutes from "./routes/auth.routes.js";
import { authenticateUser } from "./middleware/auth.middleware.js";
import "dotenv/config";
import walletRoutes from "./routes/wallet.routes.js";
import transactionRoutes from "./routes/transaction.routes.js";



const app = express();

// Middleware
app.use(helmet());

app.use(cors({
    origin: "http://localhost:5173"
}));

app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/wallet", walletRoutes);
app.use("/api/transactions", transactionRoutes);
app.use(morgan("dev"));

// Home route
app.get("/", (req,res)=>{
    res.json({message: "Welcome to PayFlow API"
    });
});


app.get("/api/auth/me", authenticateUser, (req, res) => {
  res.json({
    message: "Authenticated successfully",
    userId: req.user.userId,
  });
});

// Health check
app.get("/api/health", (req,res)=>{
    res.json({
        status: "OK",
        message: "PayFlow API is running smoothly"
    });
});

app.get("/api/health/db", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      status: "OK",
      message: "MySQL connected successfully through Prisma",
    });
  } catch (error) {
    console.error("Database connection error:", error);

    res.status(500).json({
      status: "ERROR",
      message: "Database connection failed",
    });
  }
});

//Start the server

const PORT = 5000;
app.listen(PORT,()=>{
    console.log(`PayFlow server running on port ${PORT}`);
});