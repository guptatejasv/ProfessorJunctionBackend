import express from "express";
import { protect, authorize } from "../middleware/auth.js";
import {
  getDashboard,
  getAllStudents,
  getStudentDetails,
  createStudent,
  updateStudent,
  deleteStudent,
  bulkUploadStudents,
  getAttendanceStats,
  overrideAttendance,
  getAnalytics,
  sendNotification,
} from "../controllers/admin.js";

const router = express.Router();

// All admin routes require authentication and admin role
router.use(protect, authorize("ADMIN", "SUPERADMIN"));

/**
 * @route   GET /admin/dashboard
 * @desc    Get admin dashboard statistics
 */
router.get("/dashboard", getDashboard);

/**
 * @route   GET /admin/students
 * @desc    Get all students with filters and pagination
 * @query   page, limit, search, department, course, semester
 */
router.get("/students", getAllStudents);

/**
 * @route   GET /admin/students/:studentId
 * @desc    Get specific student details with attendance history
 */
router.get("/students/:studentId", getStudentDetails);

/**
 * @route   POST /admin/students
 * @desc    Create new student (manual)
 * @body    email, phone, firstName, lastName, studentId, course, department, semester
 */
router.post("/students", createStudent);

/**
 * @route   PUT /admin/students/:studentId
 * @desc    Update student information
 * @body    firstName, lastName, phone, department, course, semester
 */
router.put("/students/:studentId", updateStudent);

/**
 * @route   DELETE /admin/students/:studentId
 * @desc    Delete student (SuperAdmin only)
 */
router.delete("/students/:studentId", deleteStudent);

/**
 * @route   POST /admin/bulk-upload
 * @desc    Bulk upload students from CSV/JSON
 * @body    students: Array of student objects
 */
router.post("/bulk-upload", bulkUploadStudents);

/**
 * @route   GET /admin/attendance
 * @desc    Get attendance statistics
 * @query   startDate, endDate, department
 */
router.get("/attendance", getAttendanceStats);

/**
 * @route   POST /admin/attendance/override
 * @desc    Override attendance for a student
 * @body    studentId, date, status, reason
 */
router.post("/attendance/override", overrideAttendance);

/**
 * @route   GET /admin/analytics
 * @desc    Get analytics dashboard
 */
router.get("/analytics", getAnalytics);

/**
 * @route   POST /admin/notify
 * @desc    Send notification to students
 * @body    title, message, targetAudience, filter, channels
 */
router.post("/notify", sendNotification);

export default router;
