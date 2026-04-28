import mongoose from "mongoose";

const chatHistorySchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // Message Details
    userMessage: {
      type: String,
      required: true,
    },
    aiResponse: {
      type: String,
      required: true,
    },

    // Context
    category: {
      type: String,
      enum: ["ACADEMIC", "CURRENT_AFFAIRS", "GENERAL", "LIBRARY_ASSISTANCE"],
      default: "GENERAL",
    },
    topic: String,
    relatedArticleId: mongoose.Schema.Types.ObjectId, // If related to current affairs

    // Token Usage (for API tracking)
    tokenUsage: {
      prompt: Number,
      completion: Number,
      total: Number,
    },

    // Cost Tracking
    estimatedCost: Number,

    // Quality Metrics
    helpful: Boolean, // User feedback
    rating: {
      type: Number,
      min: 1,
      max: 5,
    },
    feedback: String,
    reportedAsInappropriate: Boolean,

    // Message History for Context
    conversationHistory: [
      {
        role: {
          type: String,
          enum: ["user", "assistant", "system"],
        },
        content: String,
        timestamp: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    // Additional Context
    ipAddress: String,
    deviceInfo: {
      deviceId: String,
      deviceType: String,
      osVersion: String,
      appVersion: String,
    },

    // Metadata
    isArchived: {
      type: Boolean,
      default: false,
    },
    isExported: {
      type: Boolean,
      default: false,
    },
    exportedAt: Date,
    expiryDate: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    },
  },
  {
    timestamps: true,
  },
);

// Index for efficient queries
chatHistorySchema.index({ studentId: 1, createdAt: -1 });
chatHistorySchema.index({ category: 1 });
chatHistorySchema.index({ expiryDate: 1 }, { expireAfterSeconds: 0 }); // Auto-delete after expiry

// Method to calculate cost
chatHistorySchema.methods.calculateCost = function () {
  // GPT-4 pricing (as of 2024)
  const promptCostPer1k = 0.03; // $0.03 per 1K prompt tokens
  const completionCostPer1k = 0.06; // $0.06 per 1K completion tokens

  const promptCost = (this.tokenUsage.prompt / 1000) * promptCostPer1k;
  const completionCost =
    (this.tokenUsage.completion / 1000) * completionCostPer1k;

  this.estimatedCost = promptCost + completionCost;
  return this.estimatedCost;
};

// Method to add to conversation history
chatHistorySchema.methods.addToHistory = function (role, content) {
  this.conversationHistory.push({
    role,
    content,
    timestamp: new Date(),
  });
};

// Method to export conversation
chatHistorySchema.methods.exportConversation = function () {
  return {
    studentId: this.studentId,
    category: this.category,
    createdAt: this.createdAt,
    conversation: this.conversationHistory,
    feedback: {
      helpful: this.helpful,
      rating: this.rating,
      feedback: this.feedback,
    },
    tokenUsage: this.tokenUsage,
  };
};

export const ChatHistory = mongoose.model("ChatHistory", chatHistorySchema);
