import express from "express";
import * as attendanceController from "../controllers/attendance.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

// All routes require authentication
router.use(protect);

// Check-in/Check-out
router.post("/check-in", attendanceController.checkIn);
router.post("/check-out", attendanceController.checkOut);

// History and Statistics
router.get("/history", attendanceController.getAttendanceHistory);
router.get("/statistics", attendanceController.getAttendanceStats);

export default router;
