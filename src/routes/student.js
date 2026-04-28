import express from "express";
import * as studentController from "../controllers/student.js";
import { protect, optionalAuth } from "../middleware/auth.js";

const router = express.Router();

// Profile routes - Protected
router.get("/profile", protect, studentController.getProfile);
router.put("/profile", protect, studentController.updateProfile);
router.put("/change-password", protect, studentController.changePassword);
router.put("/preferences", protect, studentController.updatePreferences);

// Leaderboard routes - Public (optional auth for personal rank)
router.get("/leaderboard", optionalAuth, studentController.getLeaderboard);
router.get("/leaderboard/rank", protect, studentController.getUserRank);

export default router;
