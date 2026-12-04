import express from "express";

import {
  depositMoney,
  getTransactions,
  transferMoney,
} from "../controllers/transaction.controller.js";

import { authenticateUser } from "../middleware/auth.middleware.js";

const router = express.Router();

// Deposit money
router.post("/deposit", authenticateUser, depositMoney);

// Get transaction history
router.get("/", authenticateUser, getTransactions);

// Transfer money
router.post("/transfer", authenticateUser, transferMoney);

export default router;
