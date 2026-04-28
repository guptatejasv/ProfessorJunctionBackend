import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    libraryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Library",
      default: null,
    },

    // Check-in Details
    checkInTime: {
      type: Date,
      required: true,
    },
    checkInLocation: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
      accuracy: Number, // in meters
      address: String,
    },
    checkInMethod: {
      type: String,
      enum: ["GPS", "QR_CODE", "MANUAL"],
      default: "GPS",
    },
    checkInDeviceInfo: {
      deviceId: String,
      deviceType: String,
      osVersion: String,
      appVersion: String,
    },

    // Check-out Details
    checkOutTime: Date,
    checkOutLocation: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: [Number],
      accuracy: Number,
      address: String,
    },
    checkOutMethod: {
      type: String,
      enum: ["GPS", "QR_CODE", "MANUAL"],
    },
    checkOutDeviceInfo: {
      deviceId: String,
      deviceType: String,
      osVersion: String,
      appVersion: String,
    },

    // Duration
    totalDuration: Number, // in minutes
    totalHours: Number, // in decimal hours
    breaks: [
      {
        startTime: Date,
        endTime: Date,
        duration: Number, // in minutes
      },
    ],

    // Status & Verification
    status: {
      type: String,
      enum: ["PRESENT", "ABSENT", "OVERRIDE", "LATE"],
      default: "PRESENT",
    },
    verificationStatus: {
      type: String,
      enum: ["VERIFIED", "PENDING", "REJECTED", "FLAGGED"],
      default: "PENDING",
    },
    flagReason: String, // Reason for flagging if verification is flagged

    // Admin Notes
    adminNotes: String,
    overrideReason: String,
    overriddenBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    overriddenAt: Date,

    // Geofence Verification
    geofenceVerified: {
      type: Boolean,
      default: false,
    },
    geofenceDistance: Number, // Distance from geofence center in meters

    // GPS Validation
    gpsAccuracy: Number,
    gpsValid: Boolean,
    speedDetected: Number, // km/h (to detect impossible speeds)

    // Additional Data
    sessionNotes: String,
    disruptions: [
      {
        type: String,
        timestamp: Date,
        description: String,
      },
    ],
    locationHistory: [
      {
        timestamp: Date,
        latitude: Number,
        longitude: Number,
        accuracy: Number,
      },
    ],

    // Metadata
    date: {
      type: Date,
      default: () => new Date().setHours(0, 0, 0, 0),
      index: true,
    },
    isManualEntry: {
      type: Boolean,
      default: false,
    },
    syncedToCloud: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    index: { checkInTime: -1 },
  },
);

// Create geospatial index for location-based queries
attendanceSchema.index({ "checkInLocation.coordinates": "2dsphere" });
attendanceSchema.index({ "checkOutLocation.coordinates": "2dsphere" });

// Compound index for efficient filtering
attendanceSchema.index({ studentId: 1, date: -1 });
attendanceSchema.index({ studentId: 1, checkInTime: -1 });

// Pre-save middleware to calculate duration
attendanceSchema.pre("save", function (next) {
  if (this.checkOutTime && this.checkInTime) {
    const durationMs = this.checkOutTime - this.checkInTime;
    this.totalDuration = Math.round(durationMs / (1000 * 60)); // Convert to minutes
    this.totalHours = (this.totalDuration / 60).toFixed(2);
  }
  next();
});

// Method to verify geofence
attendanceSchema.methods.verifyGeofence = function (
  geofenceCenter,
  geofenceRadius,
) {
  const [lon, lat] = this.checkInLocation.coordinates;
  const R = 6371; // Earth's radius in km
  const dLat = (geofenceCenter.latitude - lat) * (Math.PI / 180);
  const dLon = (geofenceCenter.longitude - lon) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat * (Math.PI / 180)) *
      Math.cos(geofenceCenter.latitude * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c * 1000; // Distance in meters

  this.geofenceDistance = distance;
  this.geofenceVerified = distance <= geofenceRadius;
  return this.geofenceVerified;
};

// Method to calculate average speed
attendanceSchema.methods.calculateAverageSpeed = function () {
  if (!this.checkOutLocation || !this.checkInLocation || !this.totalDuration) {
    return 0;
  }

  const [lon1, lat1] = this.checkInLocation.coordinates;
  const [lon2, lat2] = this.checkOutLocation.coordinates;

  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  const hours = this.totalDuration / 60;
  const speed = hours > 0 ? distance / hours : 0;

  return speed; // km/h
};

export const Attendance = mongoose.model("Attendance", attendanceSchema);
