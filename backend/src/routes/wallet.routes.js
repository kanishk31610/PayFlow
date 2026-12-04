import express from "express";
import { getWallet } from "../controllers/wallet.controller.js";
import { authenticateUser } from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/", authenticateUser, getWallet);

export default router;
