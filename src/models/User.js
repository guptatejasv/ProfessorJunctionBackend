import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    // Authentication
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false,
    },
    otp: {
      type: String,
      select: false,
    },
    otpExpiry: {
      type: Date,
      select: false,
    },
    isPhoneVerified: {
      type: Boolean,
      default: false,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },

    // Personal Information
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
    },
    profilePhoto: {
      type: String,
      default: null,
    },
    dateOfBirth: Date,

    // Student Information
    studentId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
    },
    rollNumber: String,
    course: {
      type: String,
      enum: ["B.Tech", "M.Tech", "BCA", "MCA", "B.Sc", "M.Sc"],
      required: true,
    },
    department: {
      type: String,
      enum: ["CSE", "ECE", "ME", "CE", "EE", "Other"],
      required: true,
    },
    semester: {
      type: Number,
      min: 1,
      max: 8,
      required: true,
    },

    // Contact Information
    emergencyContact: String,
    emergencyPhone: String,
    address: String,

    // Role & Status
    role: {
      type: String,
      enum: ["student", "admin", "super_admin"],
      default: "student",
    },
    isActive: {
      type: Boolean,
      default: true,
    },

    // Last Activity
    lastLogin: Date,
    lastLocationUpdate: Date,

    // User Preferences
    preferences: {
      notificationsEnabled: { type: Boolean, default: true },
      darkMode: { type: Boolean, default: false },
      emailNotifications: { type: Boolean, default: true },
      pushNotifications: { type: Boolean, default: true },
      quietHours: {
        enabled: { type: Boolean, default: false },
        startTime: String, // HH:MM format
        endTime: String,
      },
      theme: {
        type: String,
        enum: ["light", "dark", "auto"],
        default: "light",
      },
    },

    // Statistics
    stats: {
      totalHours: { type: Number, default: 0 },
      totalSessions: { type: Number, default: 0 },
      averageSessionDuration: { type: Number, default: 0 },
      attendancePercentage: { type: Number, default: 0 },
      currentStreak: { type: Number, default: 0 },
      longestStreak: { type: Number, default: 0 },
      points: { type: Number, default: 0 },
      level: { type: Number, default: 1 },
      aiQueriesUsed: { type: Number, default: 0 },
      aiQueriesLimit: { type: Number, default: 100 },
      lastAiQueryDate: Date,
    },

    // Two-Factor Authentication
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: String,

    // Device Tokens
    deviceTokens: [
      {
        token: String,
        device: String,
        createdAt: { type: Date, default: Date.now },
      },
    ],

    // Refresh Tokens
    refreshTokens: [
      {
        token: String,
        createdAt: { type: Date, default: Date.now, expires: 604800 }, // 7 days
      },
    ],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// Virtual for full name
userSchema.virtual("fullName").get(function () {
  return `${this.firstName} ${this.lastName}`;
});

// Hash password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare password
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Method to get safe user object
userSchema.methods.toJSON = function () {
  const user = this.toObject();
  delete user.password;
  delete user.otp;
  delete user.otpExpiry;
  delete user.twoFactorSecret;
  return user;
};

// Index for better query performance
userSchema.index({ email: 1, studentId: 1 });
userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ createdAt: -1 });

export const User = mongoose.model("User", userSchema);
