import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // Notification Content
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    description: String,

    // Notification Type
    type: {
      type: String,
      enum: [
        "ATTENDANCE_REMINDER",
        "ANNOUNCEMENT",
        "ACHIEVEMENT",
        "ALERT",
        "CURRENT_AFFAIRS",
        "MESSAGE",
        "SYSTEM",
      ],
      default: "SYSTEM",
    },

    // Related Data
    relatedData: {
      relatedId: mongoose.Schema.Types.ObjectId,
      relatedType: {
        type: String,
        enum: ["ARTICLE", "ACHIEVEMENT", "ANNOUNCEMENT"],
      },
      metadata: mongoose.Schema.Types.Mixed,
    },

    // Status
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: Date,
    isArchived: {
      type: Boolean,
      default: false,
    },

    // Delivery
    deliveryChannels: {
      inApp: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      email: { type: Boolean, default: false },
      sms: { type: Boolean, default: false },
    },
    deliveryStatus: {
      inApp: {
        status: {
          type: String,
          enum: ["PENDING", "DELIVERED", "FAILED"],
          default: "PENDING",
        },
        timestamp: Date,
      },
      push: {
        status: {
          type: String,
          enum: ["PENDING", "DELIVERED", "FAILED"],
          default: "PENDING",
        },
        timestamp: Date,
      },
      email: {
        status: { type: String, enum: ["PENDING", "DELIVERED", "FAILED"] },
        timestamp: Date,
      },
      sms: {
        status: { type: String, enum: ["PENDING", "DELIVERED", "FAILED"] },
        timestamp: Date,
      },
    },

    // Priority & Importance
    priority: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH", "URGENT"],
      default: "MEDIUM",
    },
    requiresAction: {
      type: Boolean,
      default: false,
    },
    actionUrl: String,
    actionLabel: String,

    // Scheduling
    scheduledFor: Date,
    sentAt: Date,

    // Expiry
    expiryDate: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    },

    // Sender Information
    sentBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // Admin or system
    },

    // Analytics
    clicked: Boolean,
    clickedAt: Date,
    dismissed: Boolean,
    dismissedAt: Date,
  },
  {
    timestamps: true,
  },
);

// Index for efficient queries
notificationSchema.index({ recipientId: 1, createdAt: -1 });
notificationSchema.index({ recipientId: 1, isRead: 1 });
notificationSchema.index({ type: 1 });
notificationSchema.index({ expiryDate: 1 }, { expireAfterSeconds: 0 }); // Auto-delete after expiry

// Method to mark as read
notificationSchema.methods.markAsRead = function () {
  this.isRead = true;
  this.readAt = new Date();
  return this.save();
};

// Method to mark as unread
notificationSchema.methods.markAsUnread = function () {
  this.isRead = false;
  this.readAt = null;
  return this.save();
};

// Method to record click
notificationSchema.methods.recordClick = function () {
  this.clicked = true;
  this.clickedAt = new Date();
  return this.save();
};

// Method to record dismissal
notificationSchema.methods.recordDismissal = function () {
  this.dismissed = true;
  this.dismissedAt = new Date();
  return this.save();
};

export const Notification = mongoose.model("Notification", notificationSchema);
