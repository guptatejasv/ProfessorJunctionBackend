import mongoose from "mongoose";

const currentAffairsSchema = new mongoose.Schema(
  {
    // Content
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    summary: String, // AI-generated summary

    // Metadata
    category: {
      type: String,
      enum: [
        "EDUCATION",
        "TECHNOLOGY",
        "NATIONAL",
        "INTERNATIONAL",
        "SPORTS",
        "SCIENCE",
      ],
      default: "NATIONAL",
    },
    tags: [String],

    // Source Information
    source: {
      name: String,
      url: String,
    },
    sourceUrl: String,
    originalArticleUrl: String,

    // Media
    imageUrl: String,
    imageAlt: String,
    videoUrl: String,

    // Reading Information
    readingTime: Number, // in minutes
    wordCount: Number,

    // Author Information
    author: {
      name: String,
      email: String,
      role: {
        type: String,
        enum: ["ADMIN", "AUTO_SOURCE"],
        default: "ADMIN",
      },
    },

    // Publication
    publishedAt: {
      type: Date,
      required: true,
      index: true,
    },
    publishedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    // Lifecycle
    isActive: {
      type: Boolean,
      default: true,
    },
    expiryDate: Date,
    isFeatured: {
      type: Boolean,
      default: false,
    },
    featuredUntil: Date,

    // Engagement Metrics
    views: {
      type: Number,
      default: 0,
    },
    shares: {
      type: Number,
      default: 0,
    },
    bookmarks: {
      type: Number,
      default: 0,
    },
    discussionCount: {
      type: Number,
      default: 0,
    },

    // SEO
    seoTitle: String,
    seoDescription: String,
    seoKeywords: [String],

    // Discussion
    commentsEnabled: {
      type: Boolean,
      default: true,
    },
    comments: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        text: String,
        rating: { type: Number, min: 1, max: 5 },
        timestamp: {
          type: Date,
          default: Date.now,
        },
        likes: Number,
        replies: [
          {
            userId: {
              type: mongoose.Schema.Types.ObjectId,
              ref: "User",
            },
            text: String,
            timestamp: {
              type: Date,
              default: Date.now,
            },
          },
        ],
      },
    ],

    // Related Content
    relatedArticles: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "CurrentAffairs",
      },
    ],

    // Bookmarks by users
    bookmarkedBy: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        bookmarkedAt: {
          type: Date,
          default: Date.now,
        },
        notes: String,
      },
    ],

    // Content Quality
    isVerified: {
      type: Boolean,
      default: false,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    factCheckStatus: {
      type: String,
      enum: ["UNCHECKED", "VERIFIED", "PARTIALLY_VERIFIED", "MISLEADING"],
      default: "UNCHECKED",
    },

    // AI Analysis
    aiGenerated: Boolean,
    sentiment: {
      type: String,
      enum: ["POSITIVE", "NEGATIVE", "NEUTRAL"],
    },
    relevanceScore: Number, // For student engagement (0-1)

    // Trending
    trendingRank: Number,
    isTrending: {
      type: Boolean,
      default: false,
    },
    trendingUntil: Date,
  },
  {
    timestamps: true,
  },
);

// Index for common queries
currentAffairsSchema.index({ publishedAt: -1 });
currentAffairsSchema.index({ category: 1, isActive: 1 });
currentAffairsSchema.index({ isFeatured: 1, isActive: 1 });
currentAffairsSchema.index({ title: "text", content: "text" });
currentAffairsSchema.index({ tags: 1 });

// Pre-save middleware
currentAffairsSchema.pre("save", function (next) {
  if (!this.wordCount && this.content) {
    this.wordCount = this.content.split(/\s+/).length;
  }

  if (!this.readingTime && this.wordCount) {
    this.readingTime = Math.ceil(this.wordCount / 200); // Average 200 words per minute
  }

  next();
});

// Method to add bookmark
currentAffairsSchema.methods.addBookmark = function (userId, notes = "") {
  const existingBookmark = this.bookmarkedBy.find(
    (b) => b.userId.toString() === userId.toString(),
  );
  if (!existingBookmark) {
    this.bookmarkedBy.push({
      userId,
      bookmarkedAt: new Date(),
      notes,
    });
    this.bookmarks += 1;
  }
  return this.save();
};

// Method to remove bookmark
currentAffairsSchema.methods.removeBookmark = function (userId) {
  this.bookmarkedBy = this.bookmarkedBy.filter(
    (b) => b.userId.toString() !== userId.toString(),
  );
  this.bookmarks = Math.max(0, this.bookmarks - 1);
  return this.save();
};

// Method to add comment
currentAffairsSchema.methods.addComment = function (userId, text, rating) {
  this.comments.push({
    userId,
    text,
    rating,
    timestamp: new Date(),
    likes: 0,
    replies: [],
  });
  this.discussionCount += 1;
  return this.save();
};

// Method to increment views
currentAffairsSchema.methods.incrementViews = function () {
  this.views += 1;
  return this.save();
};

export const CurrentAffairs = mongoose.model(
  "CurrentAffairs",
  currentAffairsSchema,
);
