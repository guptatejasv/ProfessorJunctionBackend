import { CurrentAffairs } from "../models/CurrentAffairs.js";

/**
 * @route   GET /api/v1/current-affairs
 * @desc    Get current affairs articles
 * @access  Public
 */
export const getArticles = async (req, res) => {
  try {
    const {
      category,
      page = 1,
      limit = 10,
      search,
      sort = "-publishedAt",
    } = req.query;

    const query = { isActive: true };

    if (category) query.category = category;

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { tags: { $in: [search] } },
      ];
    }

    const skip = (page - 1) * limit;
    const articles = await CurrentAffairs.find(query)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .select("-content -comments")
      .lean();

    const total = await CurrentAffairs.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        articles,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error("Get articles error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve articles",
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/v1/current-affairs/:articleId
 * @desc    Get single article
 * @access  Public
 */
export const getArticleById = async (req, res) => {
  try {
    const { articleId } = req.params;

    const article = await CurrentAffairs.findById(articleId);

    if (!article) {
      return res.status(404).json({
        success: false,
        message: "Article not found",
      });
    }

    // Increment views
    article.views += 1;
    await article.save();

    res.status(200).json({
      success: true,
      data: article,
    });
  } catch (error) {
    console.error("Get article error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve article",
      error: error.message,
    });
  }
};

/**
 * @route   POST /api/v1/current-affairs/:articleId/bookmark
 * @desc    Bookmark an article
 * @access  Private
 */
export const bookmarkArticle = async (req, res) => {
  try {
    const { articleId } = req.params;
    const { notes } = req.body;
    const userId = req.user.userId;

    const article = await CurrentAffairs.findById(articleId);

    if (!article) {
      return res.status(404).json({
        success: false,
        message: "Article not found",
      });
    }

    const result = await article.addBookmark(userId, notes);

    res.status(200).json({
      success: true,
      message: "Article bookmarked",
      data: {
        totalBookmarks: result.bookmarks,
      },
    });
  } catch (error) {
    console.error("Bookmark article error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to bookmark article",
      error: error.message,
    });
  }
};

/**
 * @route   DELETE /api/v1/current-affairs/:articleId/bookmark
 * @desc    Remove article bookmark
 * @access  Private
 */
export const removeBookmark = async (req, res) => {
  try {
    const { articleId } = req.params;
    const userId = req.user.userId;

    const article = await CurrentAffairs.findById(articleId);

    if (!article) {
      return res.status(404).json({
        success: false,
        message: "Article not found",
      });
    }

    const result = await article.removeBookmark(userId);

    res.status(200).json({
      success: true,
      message: "Bookmark removed",
      data: {
        totalBookmarks: result.bookmarks,
      },
    });
  } catch (error) {
    console.error("Remove bookmark error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to remove bookmark",
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/v1/current-affairs/bookmarks
 * @desc    Get bookmarked articles
 * @access  Private
 */
export const getBookmarkedArticles = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 10 } = req.query;

    const skip = (page - 1) * limit;
    const articles = await CurrentAffairs.find({
      "bookmarkedBy.userId": userId,
    })
      .select("-comments")
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await CurrentAffairs.countDocuments({
      "bookmarkedBy.userId": userId,
    });

    res.status(200).json({
      success: true,
      data: {
        articles,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error("Get bookmarked articles error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve bookmarked articles",
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/v1/current-affairs/featured
 * @desc    Get featured articles
 * @access  Public
 */
export const getFeaturedArticles = async (req, res) => {
  try {
    const articles = await CurrentAffairs.find({
      isFeatured: true,
      isActive: true,
      featuredUntil: { $gt: new Date() },
    })
      .sort({ createdAt: -1 })
      .limit(5)
      .select("-content -comments")
      .lean();

    res.status(200).json({
      success: true,
      data: articles,
    });
  } catch (error) {
    console.error("Get featured articles error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve featured articles",
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/v1/current-affairs/trending
 * @desc    Get trending articles
 * @access  Public
 */
export const getTrendingArticles = async (req, res) => {
  try {
    const articles = await CurrentAffairs.find({
      isTrending: true,
      isActive: true,
      trendingUntil: { $gt: new Date() },
    })
      .sort({ views: -1 })
      .limit(10)
      .select("-comments")
      .lean();

    res.status(200).json({
      success: true,
      data: articles,
    });
  } catch (error) {
    console.error("Get trending articles error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve trending articles",
      error: error.message,
    });
  }
};

export default {
  getArticles,
  getArticleById,
  bookmarkArticle,
  removeBookmark,
  getBookmarkedArticles,
  getFeaturedArticles,
  getTrendingArticles,
};
