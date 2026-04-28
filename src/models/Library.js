import mongoose from "mongoose";

const librarySchema = new mongoose.Schema(
  {
    // Basic Information
    name: {
      type: String,
      required: true,
      unique: true,
    },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
    },
    description: String,

    // Location
    address: {
      street: String,
      city: String,
      state: String,
      postalCode: String,
      country: String,
    },
    coordinates: {
      latitude: Number,
      longitude: Number,
    },

    // Contact
    phone: String,
    email: String,
    website: String,

    // Capacity & Resources
    totalSeats: Number,
    computerLabs: Number,
    studyRooms: Number,
    referenceBooks: Number,
    totalBooks: Number,

    // Geofence
    geofenceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Geofence",
    },

    // Staff
    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    staff: [
      {
        staffId: mongoose.Schema.Types.ObjectId,
        name: String,
        role: String,
      },
    ],

    // Features
    features: [String], // WiFi, Parking, Food Court, etc.

    // Operating Status
    isActive: {
      type: Boolean,
      default: true,
    },

    // Statistics
    totalRegisteredStudents: {
      type: Number,
      default: 0,
    },
    averageDailyAttendance: Number,
    totalAttendanceRecords: {
      type: Number,
      default: 0,
    },

    // Configuration
    config: {
      allowMultipleCheckIn: { type: Boolean, default: false },
      attendanceThreshold: { type: Number, default: 4 }, // minimum hours to count as present
      notificationEnabled: { type: Boolean, default: true },
    },

    // Metadata
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  },
);

librarySchema.index({ code: 1 });
librarySchema.index({ geofenceId: 1 });

export const Library = mongoose.model("Library", librarySchema);
