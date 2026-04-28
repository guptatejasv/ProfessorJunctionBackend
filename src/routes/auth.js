import express from "express";
import * as authController from "../controllers/auth.js";
import { protect, verifyRefreshToken } from "../middleware/auth.js";

const router = express.Router();

// Public routes
router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/forgot-password", authController.forgotPassword);
router.post("/reset-password", authController.resetPassword);

// Protected routes
router.post("/refresh-token", verifyRefreshToken, authController.refreshToken);
router.post("/logout", protect, authController.logout);

export default router;
