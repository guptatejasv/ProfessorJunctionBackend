import mongoose from "mongoose";

const geofenceSchema = new mongoose.Schema(
  {
    // Basic Information
    name: {
      type: String,
      required: true,
      unique: true,
    },
    description: String,
    address: {
      type: String,
      required: true,
    },

    // Location
    center: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
    },
    radius: {
      type: Number,
      required: true,
      min: 10, // Minimum 10 meters
      max: 1000, // Maximum 1000 meters
    },

    // Library Details
    libraryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Library",
      required: true,
      unique: true,
    },

    // Operating Hours
    operatingHours: {
      monday: {
        isOpen: Boolean,
        openTime: String, // HH:MM format
        closeTime: String,
      },
      tuesday: {
        isOpen: Boolean,
        openTime: String,
        closeTime: String,
      },
      wednesday: {
        isOpen: Boolean,
        openTime: String,
        closeTime: String,
      },
      thursday: {
        isOpen: Boolean,
        openTime: String,
        closeTime: String,
      },
      friday: {
        isOpen: Boolean,
        openTime: String,
        closeTime: String,
      },
      saturday: {
        isOpen: Boolean,
        openTime: String,
        closeTime: String,
      },
      sunday: {
        isOpen: Boolean,
        openTime: String,
        closeTime: String,
      },
      holidays: [
        {
          date: Date,
          name: String,
        },
      ],
    },

    // Settings
    isActive: {
      type: Boolean,
      default: true,
    },
    toleranceDistance: {
      type: Number,
      default: 10, // meters
      description: "Tolerance for GPS accuracy validation",
    },
    requiresGPS: {
      type: Boolean,
      default: true,
    },
    allowQRCode: {
      type: Boolean,
      default: true,
    },
    allowManualOverride: {
      type: Boolean,
      default: true,
    },

    // Capacity
    totalCapacity: Number,
    currentOccupancy: {
      type: Number,
      default: 0,
    },

    // Statistics
    totalStudents: {
      type: Number,
      default: 0,
    },
    averageDailyVisitors: Number,
    peakHours: [String], // Time periods in HH:MM format

    // Sub-zones (for large libraries)
    zones: [
      {
        name: String,
        type: String, // 'STUDY_AREA', 'COMPUTER_LAB', 'REFERENCE_SECTION', etc.
        capacity: Number,
        currentOccupancy: Number,
        center: {
          latitude: Number,
          longitude: Number,
        },
        radius: Number,
      },
    ],

    // Contact Information
    contactPhone: String,
    contactEmail: String,
    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    // Metadata
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    lastUpdatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  },
);

// Create geospatial index
geofenceSchema.index({ "center.coordinates": "2dsphere" });
geofenceSchema.index({ libraryId: 1 });
geofenceSchema.index({ isActive: 1 });

// Method to check if point is within geofence
geofenceSchema.methods.isPointInside = function (
  latitude,
  longitude,
  toleranceMeters = this.toleranceDistance,
) {
  const R = 6371; // Earth's radius in km
  const dLat = (latitude - this.center.coordinates[1]) * (Math.PI / 180);
  const dLon = (longitude - this.center.coordinates[0]) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(this.center.coordinates[1] * (Math.PI / 180)) *
      Math.cos(latitude * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c * 1000; // Distance in meters

  return distance <= this.radius + toleranceMeters;
};

// Method to calculate distance from center
geofenceSchema.methods.getDistance = function (latitude, longitude) {
  const R = 6371; // Earth's radius in km
  const dLat = (latitude - this.center.coordinates[1]) * (Math.PI / 180);
  const dLon = (longitude - this.center.coordinates[0]) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(this.center.coordinates[1] * (Math.PI / 180)) *
      Math.cos(latitude * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c * 1000; // Distance in meters
};

// Method to check if library is open
geofenceSchema.methods.isLibraryOpen = function (date = new Date()) {
  const dayOfWeek = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ][date.getDay()];
  const hours = this.operatingHours[dayOfWeek];

  if (!hours || !hours.isOpen) {
    return false;
  }

  // Check holidays
  const today = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const isHoliday = this.operatingHours.holidays.some((holiday) => {
    const holidayDate = new Date(
      holiday.date.getFullYear(),
      holiday.date.getMonth(),
      holiday.date.getDate(),
    );
    return today.getTime() === holidayDate.getTime();
  });

  if (isHoliday) {
    return false;
  }

  const [openHour, openMin] = hours.openTime.split(":").map(Number);
  const [closeHour, closeMin] = hours.closeTime.split(":").map(Number);
  const currentHour = date.getHours();
  const currentMin = date.getMinutes();

  const currentTime = currentHour * 60 + currentMin;
  const openTime = openHour * 60 + openMin;
  const closeTime = closeHour * 60 + closeMin;

  return currentTime >= openTime && currentTime < closeTime;
};

// Method to get time until opening/closing
geofenceSchema.methods.getTimeToOpenClose = function (date = new Date()) {
  const dayOfWeek = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ][date.getDay()];
  const hours = this.operatingHours[dayOfWeek];

  if (!hours || !hours.isOpen) {
    return { status: "closed", minutesToEvent: null };
  }

  const [openHour, openMin] = hours.openTime.split(":").map(Number);
  const [closeHour, closeMin] = hours.closeTime.split(":").map(Number);
  const currentHour = date.getHours();
  const currentMin = date.getMinutes();

  const currentTime = currentHour * 60 + currentMin;
  const openTime = openHour * 60 + openMin;
  const closeTime = closeHour * 60 + closeMin;

  if (currentTime < openTime) {
    return { status: "opening_soon", minutesToEvent: openTime - currentTime };
  } else if (currentTime < closeTime) {
    return { status: "open", minutesToEvent: closeTime - currentTime };
  } else {
    return { status: "closed", minutesToEvent: null };
  }
};

export const Geofence = mongoose.model("Geofence", geofenceSchema);
