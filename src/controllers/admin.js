import asyncHandler from "../middleware/errorHandler.js";
import User from "../models/User.js";
import Attendance from "../models/Attendance.js";
import { Leaderboard } from "../models/Achievement.js";
import ChatHistory from "../models/ChatHistory.js";
import Notification from "../models/Notification.js";

/**
 * @desc    Get dashboard statistics
 * @route   GET /admin/dashboard
 * @access  Private (Admin/SuperAdmin)
 */
export const getDashboard = asyncHandler(async (req, res) => {
  const [totalStudents, todayAttendance, totalChatQueries, averageAttendance] =
    await Promise.all([
      User.countDocuments({ role: "STUDENT" }),
      Attendance.countDocuments({
        checkInTime: {
          $gte: new Date().setHours(0, 0, 0, 0),
          $lte: new Date().setHours(23, 59, 59, 999),
        },
      }),
      ChatHistory.countDocuments(),
      Attendance.aggregate([
        {
          $group: {
            _id: null,
            averageAttendance: {
              $avg: {
                $cond: [{ $eq: ["$status", "PRESENT"] }, 1, 0],
              },
            },
          },
        },
      ]),
    ]);

  res.status(200).json({
    success: true,
    data: {
      totalStudents,
      todayAttendance,
      totalChatQueries,
      averageAttendance: averageAttendance[0]?.averageAttendance || 0,
      timestamp: new Date(),
    },
  });
});

/**
 * @desc    Get all students with pagination and filters
 * @route   GET /admin/students
 * @access  Private (Admin/SuperAdmin)
 */
export const getAllStudents = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    search,
    department,
    course,
    semester,
  } = req.query;
  const skip = (page - 1) * limit;

  let query = { role: "STUDENT" };

  if (search) {
    query.$or = [
      { firstName: { $regex: search, $options: "i" } },
      { lastName: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      { studentId: { $regex: search, $options: "i" } },
    ];
  }

  if (department) query.department = department;
  if (course) query.course = course;
  if (semester) query.semester = parseInt(semester);

  const [students, total] = await Promise.all([
    User.find(query)
      .select("-password -refreshTokens")
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 }),
    User.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    data: students,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

/**
 * @desc    Get student details with attendance history
 * @route   GET /admin/students/:studentId
 * @access  Private (Admin/SuperAdmin)
 */
export const getStudentDetails = asyncHandler(async (req, res) => {
  const student = await User.findById(req.params.studentId);

  if (!student || student.role !== "STUDENT") {
    return res.status(404).json({
      success: false,
      message: "Student not found",
    });
  }

  const attendanceRecords = await Attendance.find({
    userId: req.params.studentId,
  })
    .sort({ checkInTime: -1 })
    .limit(30);

  const chatStats = await ChatHistory.countDocuments({
    userId: req.params.studentId,
  });

  res.status(200).json({
    success: true,
    data: {
      student: student.toJSON(),
      attendance: attendanceRecords,
      chatUsage: chatStats,
      attendancePercentage: student.attendancePercentage,
      totalHours: student.totalHours,
    },
  });
});

/**
 * @desc    Create new student (manual)
 * @route   POST /admin/students
 * @access  Private (Admin/SuperAdmin)
 */
export const createStudent = asyncHandler(async (req, res) => {
  const {
    email,
    phone,
    firstName,
    lastName,
    studentId,
    course,
    department,
    semester,
  } = req.body;

  // Check if student already exists
  let student = await User.findOne({ $or: [{ email }, { studentId }] });

  if (student) {
    return res.status(400).json({
      success: false,
      message: "Student already exists",
    });
  }

  // Generate temporary password
  const tempPassword = Math.random().toString(36).slice(-8);

  student = await User.create({
    email,
    phone,
    firstName,
    lastName,
    studentId,
    course,
    department,
    semester,
    password: tempPassword,
    role: "STUDENT",
    isVerified: false,
  });

  res.status(201).json({
    success: true,
    data: {
      student: student.toJSON(),
      tempPassword: tempPassword,
      message:
        "Student created. Share temporary password and ask to change it on first login.",
    },
  });
});

/**
 * @desc    Update student information
 * @route   PUT /admin/students/:studentId
 * @access  Private (Admin/SuperAdmin)
 */
export const updateStudent = asyncHandler(async (req, res) => {
  const student = await User.findById(req.params.studentId);

  if (!student || student.role !== "STUDENT") {
    return res.status(404).json({
      success: false,
      message: "Student not found",
    });
  }

  // Update allowed fields
  const allowedUpdates = [
    "firstName",
    "lastName",
    "phone",
    "department",
    "course",
    "semester",
  ];
  const updates = {};

  allowedUpdates.forEach((field) => {
    if (req.body[field]) {
      updates[field] = req.body[field];
    }
  });

  const updatedStudent = await User.findByIdAndUpdate(
    req.params.studentId,
    updates,
    { new: true, runValidators: true },
  );

  res.status(200).json({
    success: true,
    data: updatedStudent.toJSON(),
  });
});

/**
 * @desc    Delete student
 * @route   DELETE /admin/students/:studentId
 * @access  Private (SuperAdmin only)
 */
export const deleteStudent = asyncHandler(async (req, res) => {
  if (req.user.role !== "SUPERADMIN") {
    return res.status(403).json({
      success: false,
      message: "Only Super Admins can delete students",
    });
  }

  const student = await User.findById(req.params.studentId);

  if (!student || student.role !== "STUDENT") {
    return res.status(404).json({
      success: false,
      message: "Student not found",
    });
  }

  await User.findByIdAndDelete(req.params.studentId);
  await Attendance.deleteMany({ userId: req.params.studentId });
  await ChatHistory.deleteMany({ userId: req.params.studentId });

  res.status(200).json({
    success: true,
    message: "Student deleted successfully",
  });
});

/**
 * @desc    Bulk upload students via CSV
 * @route   POST /admin/bulk-upload
 * @access  Private (Admin/SuperAdmin)
 */
export const bulkUploadStudents = asyncHandler(async (req, res) => {
  const { students } = req.body; // Array of student objects

  if (!Array.isArray(students) || students.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Students array is required",
    });
  }

  const results = {
    success: [],
    failed: [],
  };

  for (const studentData of students) {
    try {
      const existing = await User.findOne({
        $or: [
          { email: studentData.email },
          { studentId: studentData.studentId },
        ],
      });

      if (existing) {
        results.failed.push({
          studentId: studentData.studentId,
          reason: "Already exists",
        });
        continue;
      }

      const tempPassword = Math.random().toString(36).slice(-8);

      const newStudent = await User.create({
        ...studentData,
        password: tempPassword,
        role: "STUDENT",
        isVerified: false,
      });

      results.success.push({
        studentId: newStudent.studentId,
        email: newStudent.email,
        tempPassword,
      });
    } catch (error) {
      results.failed.push({
        studentId: studentData.studentId,
        reason: error.message,
      });
    }
  }

  res.status(201).json({
    success: true,
    data: results,
    summary: {
      totalProcessed: students.length,
      successCount: results.success.length,
      failedCount: results.failed.length,
    },
  });
});

/**
 * @desc    Get attendance statistics
 * @route   GET /admin/attendance
 * @access  Private (Admin/SuperAdmin)
 */
export const getAttendanceStats = asyncHandler(async (req, res) => {
  const { startDate, endDate, department } = req.query;

  let query = {};

  if (startDate && endDate) {
    query.checkInTime = {
      $gte: new Date(startDate),
      $lte: new Date(endDate),
    };
  }

  if (department) {
    const deptStudents = await User.find({ department }).select("_id");
    const studentIds = deptStudents.map((s) => s._id);
    query.userId = { $in: studentIds };
  }

  const stats = await Attendance.aggregate([
    { $match: query },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        avgDuration: { $avg: "$totalDuration" },
      },
    },
  ]);

  const dailyStats = await Attendance.aggregate([
    { $match: query },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$checkInTime" } },
        count: { $sum: 1 },
        avgDuration: { $avg: "$totalDuration" },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  res.status(200).json({
    success: true,
    data: {
      statusStats: stats,
      dailyStats: dailyStats,
    },
  });
});

/**
 * @desc    Override attendance record
 * @route   POST /admin/attendance/override
 * @access  Private (Admin/SuperAdmin)
 */
export const overrideAttendance = asyncHandler(async (req, res) => {
  const { studentId, date, status, reason } = req.body;

  let attendance = await Attendance.findOne({
    userId: studentId,
    checkInTime: {
      $gte: new Date(date).setHours(0, 0, 0, 0),
      $lte: new Date(date).setHours(23, 59, 59, 999),
    },
  });

  if (!attendance) {
    attendance = await Attendance.create({
      userId: studentId,
      checkInTime: new Date(date),
      status: status,
      isOverride: true,
      overrideReason: reason,
      overriddenBy: req.user._id,
    });
  } else {
    attendance.status = status;
    attendance.isOverride = true;
    attendance.overrideReason = reason;
    attendance.overriddenBy = req.user._id;
    await attendance.save();
  }

  res.status(200).json({
    success: true,
    data: attendance,
  });
});

/**
 * @desc    Get analytics dashboard
 * @route   GET /admin/analytics
 * @access  Private (Admin/SuperAdmin)
 */
export const getAnalytics = asyncHandler(async (req, res) => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [
    totalUsers,
    activeUsers,
    totalAttendance,
    averageHours,
    topStudents,
    usageChart,
  ] = await Promise.all([
    User.countDocuments({ role: "STUDENT" }),
    User.countDocuments({
      role: "STUDENT",
      lastLogin: { $gte: thirtyDaysAgo },
    }),
    Attendance.countDocuments({
      checkInTime: { $gte: thirtyDaysAgo },
    }),
    Attendance.aggregate([
      {
        $group: {
          _id: null,
          avgDuration: { $avg: "$totalDuration" },
        },
      },
    ]),
    Leaderboard.find()
      .sort({ points: -1 })
      .limit(10)
      .populate("userId", "firstName lastName studentId"),
    ChatHistory.aggregate([
      {
        $match: { createdAt: { $gte: thirtyDaysAgo } },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  res.status(200).json({
    success: true,
    data: {
      userStats: {
        totalUsers,
        activeUsers,
        activityRate: ((activeUsers / totalUsers) * 100).toFixed(2) + "%",
      },
      attendanceStats: {
        totalRecords: totalAttendance,
        averageHoursPerDay: averageHours[0]?.avgDuration || 0,
      },
      topStudents,
      usageChart,
      period: "Last 30 Days",
    },
  });
});

/**
 * @desc    Send notification to students
 * @route   POST /admin/notify
 * @access  Private (Admin/SuperAdmin)
 */
export const sendNotification = asyncHandler(async (req, res) => {
  const {
    title,
    message,
    targetAudience, // ALL, DEPARTMENT, COURSE, INACTIVE
    filter = {},
    channels = ["IN_APP", "PUSH"],
  } = req.body;

  let query = { role: "STUDENT" };

  if (targetAudience === "DEPARTMENT" && filter.department) {
    query.department = filter.department;
  } else if (targetAudience === "COURSE" && filter.course) {
    query.course = filter.course;
  } else if (targetAudience === "INACTIVE") {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    query.lastLogin = { $lt: thirtyDaysAgo };
  }

  const students = await User.find(query).select("_id");

  const notifications = students.map((student) => ({
    userId: student._id,
    title,
    message,
    channels,
    priority: "HIGH",
    sentBy: req.user._id,
  }));

  const result = await Notification.insertMany(notifications);

  res.status(201).json({
    success: true,
    data: {
      notificationsSent: result.length,
      message: "Notifications queued for delivery",
    },
  });
});

export default {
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
};
