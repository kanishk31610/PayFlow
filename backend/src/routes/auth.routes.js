import express from "express";
import {
  registerUser,
  googleLogin,
  loginUser,
} from "../controllers/auth.controller.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/google", googleLogin);
router.post("/login", loginUser);

export default router;
