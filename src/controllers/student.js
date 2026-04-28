import { User } from "../models/User.js";
import { Leaderboard } from "../models/Achievement.js";
import bcrypt from "bcryptjs";

/**
 * @route   GET /api/v1/students/profile
 * @desc    Get user profile
 * @access  Private
 */
export const getProfile = async (req, res) => {
  try {
    const userId = req.user.userId;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const userJson = user.toJSON();

    res.status(200).json({
      success: true,
      data: userJson,
    });
  } catch (error) {
    console.error("Get profile error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve profile",
      error: error.message,
    });
  }
};

/**
 * @route   PUT /api/v1/students/profile
 * @desc    Update user profile
 * @access  Private
 */
export const updateProfile = async (req, res) => {
  try {
    const userId = req.user.userId;
    const {
      firstName,
      lastName,
      phone,
      address,
      emergencyContact,
      emergencyPhone,
      dateOfBirth,
    } = req.body;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Update allowed fields
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (phone && phone !== user.phone) {
      // Check if phone already exists
      const existingUser = await User.findOne({ phone });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: "Phone number already exists",
        });
      }
      user.phone = phone;
      user.isPhoneVerified = false;
    }
    if (address) user.address = address;
    if (emergencyContact) user.emergencyContact = emergencyContact;
    if (emergencyPhone) user.emergencyPhone = emergencyPhone;
    if (dateOfBirth) user.dateOfBirth = dateOfBirth;

    await user.save();

    const userJson = user.toJSON();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: userJson,
    });
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update profile",
      error: error.message,
    });
  }
};

/**
 * @route   PUT /api/v1/students/change-password
 * @desc    Change password
 * @access  Private
 */
export const changePassword = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { currentPassword, newPassword, confirmPassword } = req.body;

    // Validation
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match",
      });
    }

    const user = await User.findById(userId).select("+password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Verify current password
    const isPasswordValid = await user.comparePassword(currentPassword);

    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("Change password error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to change password",
      error: error.message,
    });
  }
};

/**
 * @route   PUT /api/v1/students/preferences
 * @desc    Update user preferences
 * @access  Private
 */
export const updatePreferences = async (req, res) => {
  try {
    const userId = req.user.userId;
    const {
      notificationsEnabled,
      darkMode,
      emailNotifications,
      pushNotifications,
      theme,
    } = req.body;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Update preferences
    if (typeof notificationsEnabled === "boolean")
      user.preferences.notificationsEnabled = notificationsEnabled;
    if (typeof darkMode === "boolean") user.preferences.darkMode = darkMode;
    if (typeof emailNotifications === "boolean")
      user.preferences.emailNotifications = emailNotifications;
    if (typeof pushNotifications === "boolean")
      user.preferences.pushNotifications = pushNotifications;
    if (theme) user.preferences.theme = theme;

    await user.save();

    res.status(200).json({
      success: true,
      message: "Preferences updated successfully",
      data: user.preferences,
    });
  } catch (error) {
    console.error("Update preferences error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update preferences",
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/v1/students/leaderboard
 * @desc    Get leaderboard
 * @access  Public
 */
export const getLeaderboard = async (req, res) => {
  try {
    const { period = "global", limit = 10 } = req.query;

    let sortField = "points";
    if (period === "weekly") sortField = "weeklyPoints";
    else if (period === "monthly") sortField = "monthlyPoints";

    const leaderboard = await Leaderboard.find()
      .sort({ [sortField]: -1 })
      .limit(parseInt(limit))
      .populate(
        "studentId",
        "firstName lastName fullName profilePhoto studentId course",
      )
      .lean();

    res.status(200).json({
      success: true,
      data: leaderboard,
    });
  } catch (error) {
    console.error("Get leaderboard error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve leaderboard",
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/v1/students/leaderboard/rank
 * @desc    Get user rank in leaderboard
 * @access  Private
 */
export const getUserRank = async (req, res) => {
  try {
    const userId = req.user.userId;

    const userLeaderboard = await Leaderboard.findOne({ studentId: userId });

    if (!userLeaderboard) {
      return res.status(404).json({
        success: false,
        message: "User rank not found",
      });
    }

    res.status(200).json({
      success: true,
      data: userLeaderboard,
    });
  } catch (error) {
    console.error("Get user rank error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve user rank",
      error: error.message,
    });
  }
};

export default {
  getProfile,
  updateProfile,
  changePassword,
  updatePreferences,
  getLeaderboard,
  getUserRank,
};
