import express from "express";
import * as aiController from "../controllers/ai.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

// All routes require authentication
router.use(protect);

// Chat routes
router.post("/chat", aiController.sendMessage);
router.get("/history", aiController.getChatHistory);
router.delete("/history/:messageId", aiController.deleteMessage);

// Rating and Statistics
router.post("/rate/:messageId", aiController.rateResponse);
router.get("/statistics", aiController.getAIStatistics);

// Export
router.post("/export", aiController.exportConversation);

export default router;
