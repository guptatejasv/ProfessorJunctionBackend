import express from "express";
import * as currentAffairsController from "../controllers/currentAffairs.js";
import { protect, optionalAuth } from "../middleware/auth.js";

const router = express.Router();

// Public routes
router.get("/", currentAffairsController.getArticles);
router.get("/featured", currentAffairsController.getFeaturedArticles);
router.get("/trending", currentAffairsController.getTrendingArticles);
router.get("/:articleId", currentAffairsController.getArticleById);

// Protected routes (bookmark operations)
router.post(
  "/:articleId/bookmark",
  protect,
  currentAffairsController.bookmarkArticle,
);
router.delete(
  "/:articleId/bookmark",
  protect,
  currentAffairsController.removeBookmark,
);
router.get(
  "/bookmarks",
  protect,
  currentAffairsController.getBookmarkedArticles,
);

export default router;
