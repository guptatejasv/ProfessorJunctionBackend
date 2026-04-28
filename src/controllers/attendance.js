import { Attendance } from "../models/Attendance.js";
import { User } from "../models/User.js";
import { Geofence } from "../models/Geofence.js";
import { calculateDistance, isPointInGeofence } from "../utils/location.js";
import config from "../config/index.js";

/**
 * @route   POST /api/v1/attendance/check-in
 * @desc    Mark student check-in
 * @access  Private
 */
export const checkIn = async (req, res) => {
  try {
    const { latitude, longitude, accuracy, libraryId } = req.body;
    const userId = req.user.userId;

    // Validation
    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: "Latitude and longitude are required",
      });
    }

    // Check if user already checked in today
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existingCheckIn = await Attendance.findOne({
      studentId: userId,
      date: { $gte: today },
      checkInTime: { $exists: true },
      checkOutTime: { $exists: false },
    });

    if (existingCheckIn) {
      return res.status(400).json({
        success: false,
        message: "Already checked in today. Please check out first.",
      });
    }

    // Verify geofence
    const geofence = await Geofence.findById(libraryId || config.GEOFENCE_ID);

    if (!geofence) {
      return res.status(404).json({
        success: false,
        message: "Library not found",
      });
    }

    const geofenceCheck = isPointInGeofence(
      latitude,
      longitude,
      geofence.center.coordinates[1],
      geofence.center.coordinates[0],
      geofence.radius,
      geofence.toleranceDistance,
    );

    if (!geofenceCheck.isInside) {
      return res.status(400).json({
        success: false,
        message: "You are not within the library geofence",
        data: {
          distance: geofenceCheck.distance,
          required: geofence.radius,
        },
      });
    }

    // Create attendance record
    const attendance = new Attendance({
      studentId: userId,
      libraryId: libraryId,
      checkInTime: new Date(),
      checkInLocation: {
        type: "Point",
        coordinates: [longitude, latitude],
        accuracy: accuracy || config.ATTENDANCE_GPS_ACCURACY,
      },
      checkInMethod: "GPS",
      status: "PRESENT",
      verificationStatus: "VERIFIED",
      geofenceVerified: true,
      geofenceDistance: geofenceCheck.distance,
      date: today,
    });

    await attendance.save();

    // Update user stats
    const user = await User.findById(userId);
    user.stats.totalSessions += 1;
    await user.save();

    res.status(201).json({
      success: true,
      message: "Check-in successful",
      data: {
        attendanceId: attendance._id,
        checkInTime: attendance.checkInTime,
        location: {
          latitude,
          longitude,
          distance: geofenceCheck.distance,
        },
      },
    });
  } catch (error) {
    console.error("Check-in error:", error);
    res.status(500).json({
      success: false,
      message: "Check-in failed",
      error: error.message,
    });
  }
};

/**
 * @route   POST /api/v1/attendance/check-out
 * @desc    Mark student check-out
 * @access  Private
 */
export const checkOut = async (req, res) => {
  try {
    const { latitude, longitude, accuracy, attendanceId } = req.body;
    const userId = req.user.userId;

    // Find ongoing attendance record
    let attendance = attendanceId
      ? await Attendance.findById(attendanceId)
      : await Attendance.findOne({
          studentId: userId,
          checkOutTime: { $exists: false },
        });

    if (!attendance) {
      return res.status(404).json({
        success: false,
        message: "No ongoing attendance session found",
      });
    }

    // Verify ownership
    if (attendance.studentId.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized to modify this attendance record",
      });
    }

    // Update check-out details
    attendance.checkOutTime = new Date();
    attendance.checkOutLocation = {
      type: "Point",
      coordinates: [longitude, latitude],
      accuracy: accuracy || config.ATTENDANCE_GPS_ACCURACY,
    };
    attendance.checkOutMethod = "GPS";

    // Calculate duration
    const durationMs = attendance.checkOutTime - attendance.checkInTime;
    attendance.totalDuration = Math.round(durationMs / (1000 * 60)); // minutes
    attendance.totalHours = (attendance.totalDuration / 60).toFixed(2);

    await attendance.save();

    // Update user statistics
    const user = await User.findById(userId);
    user.stats.totalHours =
      parseFloat(user.stats.totalHours) + parseFloat(attendance.totalHours);
    user.stats.averageSessionDuration =
      (user.stats.averageSessionDuration * (user.stats.totalSessions - 1) +
        attendance.totalDuration) /
      user.stats.totalSessions;

    // Update attendance percentage
    const attendanceRecords = await Attendance.find({
      studentId: userId,
      status: "PRESENT",
    });
    const totalAttendances = await Attendance.countDocuments({
      studentId: userId,
    });
    user.stats.attendancePercentage =
      totalAttendances > 0
        ? (attendanceRecords.length / totalAttendances) * 100
        : 0;

    await user.save();

    res.status(200).json({
      success: true,
      message: "Check-out successful",
      data: {
        attendanceId: attendance._id,
        checkInTime: attendance.checkInTime,
        checkOutTime: attendance.checkOutTime,
        totalDuration: attendance.totalDuration,
        totalHours: attendance.totalHours,
        location: {
          latitude,
          longitude,
        },
      },
    });
  } catch (error) {
    console.error("Check-out error:", error);
    res.status(500).json({
      success: false,
      message: "Check-out failed",
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/v1/attendance/history
 * @desc    Get attendance history
 * @access  Private
 */
export const getAttendanceHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10, startDate, endDate, status } = req.query;
    const userId = req.user.userId;

    const query = { studentId: userId };

    // Date filtering
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    // Status filtering
    if (status) query.status = status;

    const skip = (page - 1) * limit;
    const attendance = await Attendance.find(query)
      .sort({ checkInTime: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await Attendance.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        attendance,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error("Get attendance history error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve attendance history",
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/v1/attendance/statistics
 * @desc    Get attendance statistics
 * @access  Private
 */
export const getAttendanceStats = async (req, res) => {
  try {
    const userId = req.user.userId;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Calculate additional stats
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayAttendance = await Attendance.findOne({
      studentId: userId,
      date: today,
    });

    const thisWeekAttendance = await Attendance.find({
      studentId: userId,
      checkInTime: {
        $gte: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000),
      },
    });

    const thisMonthAttendance = await Attendance.find({
      studentId: userId,
      checkInTime: {
        $gte: new Date(today.getFullYear(), today.getMonth(), 1),
      },
    });

    res.status(200).json({
      success: true,
      data: {
        totalHours: user.stats.totalHours,
        totalSessions: user.stats.totalSessions,
        averageSessionDuration: user.stats.averageSessionDuration,
        attendancePercentage: user.stats.attendancePercentage.toFixed(2),
        currentStreak: user.stats.currentStreak,
        longestStreak: user.stats.longestStreak,
        today: {
          present: todayAttendance ? true : false,
          hours: todayAttendance ? todayAttendance.totalHours : 0,
        },
        thisWeek: {
          sessions: thisWeekAttendance.length,
          hours: thisWeekAttendance
            .reduce((sum, a) => sum + parseFloat(a.totalHours || 0), 0)
            .toFixed(2),
        },
        thisMonth: {
          sessions: thisMonthAttendance.length,
          hours: thisMonthAttendance
            .reduce((sum, a) => sum + parseFloat(a.totalHours || 0), 0)
            .toFixed(2),
        },
      },
    });
  } catch (error) {
    console.error("Get attendance stats error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve attendance statistics",
      error: error.message,
    });
  }
};

export default {
  checkIn,
  checkOut,
  getAttendanceHistory,
  getAttendanceStats,
};
