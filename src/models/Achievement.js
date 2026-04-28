import mongoose from "mongoose";

const achievementSchema = new mongoose.Schema(
  {
    // Basic Information
    name: {
      type: String,
      required: true,
      unique: true,
    },
    description: String,
    icon: String, // URL or emoji
    category: {
      type: String,
      enum: ["STREAK", "HOURS", "ENGAGEMENT", "MILESTONE", "SPECIAL"],
      default: "MILESTONE",
    },

    // Requirements
    requirementType: {
      type: String,
      enum: [
        "TOTAL_HOURS",
        "CONSECUTIVE_DAYS",
        "ATTENDANCE_COUNT",
        "AI_QUERIES",
        "ENGAGEMENT_POINTS",
      ],
      required: true,
    },
    requirementValue: {
      type: Number,
      required: true,
    },

    // Rewards
    pointsReward: {
      type: Number,
      default: 0,
    },
    badgeId: String,
    levelUnlock: {
      type: Number,
      default: null,
    },

    // Display
    displayOrder: Number,
    isPublic: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },

    // Rarity
    rarity: {
      type: String,
      enum: ["COMMON", "RARE", "EPIC", "LEGENDARY"],
      default: "COMMON",
    },

    // Unlocks
    unlockedBy: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        unlockedAt: Date,
        progress: Number, // Percentage (0-100)
      },
    ],

    // Statistics
    totalUnlocked: {
      type: Number,
      default: 0,
    },
    percentageUnlocked: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  },
);

// Method to check if user has achieved this
achievementSchema.methods.isUnlockedByUser = function (userId) {
  return this.unlockedBy.some((u) => u.userId.toString() === userId.toString());
};

// Method to get user's progress
achievementSchema.methods.getUserProgress = function (userId) {
  const unlock = this.unlockedBy.find(
    (u) => u.userId.toString() === userId.toString(),
  );
  return unlock ? unlock.progress : 0;
};

export const Achievement = mongoose.model("Achievement", achievementSchema);

// Leaderboard Schema
const leaderboardSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    libraryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Library",
    },

    // Ranking
    globalRank: Number,
    departmentRank: Number,
    courseRank: Number,

    // Scores
    points: {
      type: Number,
      default: 0,
    },
    totalHours: {
      type: Number,
      default: 0,
    },
    sessionCount: {
      type: Number,
      default: 0,
    },
    currentStreak: {
      type: Number,
      default: 0,
    },
    longestStreak: {
      type: Number,
      default: 0,
    },
    level: {
      type: Number,
      default: 1,
    },
    achievements: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Achievement",
      },
    ],

    // Period Scores
    weeklyPoints: {
      type: Number,
      default: 0,
    },
    monthlyPoints: {
      type: Number,
      default: 0,
    },
    weeklyRank: Number,
    monthlyRank: Number,

    // Last Updated
    lastUpdated: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

leaderboardSchema.index({ points: -1 });
leaderboardSchema.index({ globalRank: 1 });
leaderboardSchema.index({ departmentRank: 1 });
leaderboardSchema.index({ weeklyPoints: -1 });

// Method to update rank
leaderboardSchema.methods.updateRank = async function () {
  const Model = mongoose.model("Leaderboard", leaderboardSchema);

  // Calculate global rank
  const globalRankCount = await Model.countDocuments({
    points: { $gt: this.points },
  });
  this.globalRank = globalRankCount + 1;

  this.lastUpdated = new Date();
  return this.save();
};

export const Leaderboard = mongoose.model("Leaderboard", leaderboardSchema);
