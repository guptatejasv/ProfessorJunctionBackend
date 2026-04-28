import { ChatHistory } from "../models/ChatHistory.js";
import { User } from "../models/User.js";
import chatGPTService from "../services/chatgpt.js";
import config from "../config/index.js";

/**
 * @route   POST /api/v1/ai/chat
 * @desc    Send message to ChatGPT
 * @access  Private
 */
export const sendMessage = async (req, res) => {
  try {
    const { message, category = "GENERAL", articleId } = req.body;
    const userId = req.user.userId;

    // Validation
    if (!message || message.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "Message cannot be empty",
      });
    }

    if (message.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Message is too long (max 5000 characters)",
      });
    }

    // Check daily usage limit
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const lastQueryDate = user.stats.lastAiQueryDate
      ? new Date(user.stats.lastAiQueryDate)
      : null;
    const lastQueryToday =
      lastQueryDate &&
      lastQueryDate.getFullYear() === today.getFullYear() &&
      lastQueryDate.getMonth() === today.getMonth() &&
      lastQueryDate.getDate() === today.getDate();

    if (
      lastQueryToday &&
      user.stats.aiQueriesUsed >= user.stats.aiQueriesLimit
    ) {
      return res.status(429).json({
        success: false,
        message: "Daily AI query limit exceeded",
        data: {
          used: user.stats.aiQueriesUsed,
          limit: user.stats.aiQueriesLimit,
        },
      });
    }

    // Get conversation history for context
    const conversationHistory = await ChatHistory.find({
      studentId: userId,
      category,
    })
      .sort({ createdAt: -1 })
      .limit(5)
      .select("conversationHistory")
      .lean();

    const messages = [];
    if (conversationHistory.length > 0) {
      conversationHistory.reverse().forEach((chat) => {
        if (chat.conversationHistory) {
          messages.push(...chat.conversationHistory.slice(-4)); // Last 4 messages from each
        }
      });
    }

    // Send message to ChatGPT
    const result = await chatGPTService.sendMessage(
      userId,
      message,
      category,
      messages,
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: "Failed to get AI response",
        data: {
          fallbackResponse: result.fallbackResponse,
        },
      });
    }

    // Update user stats
    if (!lastQueryToday) {
      user.stats.aiQueriesUsed = 1;
      user.stats.lastAiQueryDate = new Date();
    } else {
      user.stats.aiQueriesUsed += 1;
    }

    // Add points for engagement
    user.stats.points += 5;

    await user.save();

    res.status(200).json({
      success: true,
      message: "Response received",
      data: {
        messageId: result.messageId,
        response: result.response,
        tokenUsage: result.tokenUsage,
        userStats: {
          queriesUsed: user.stats.aiQueriesUsed,
          queriesLimit: user.stats.aiQueriesLimit,
        },
      },
    });
  } catch (error) {
    console.error("Send message error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to send message",
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/v1/ai/history
 * @desc    Get chat history
 * @access  Private
 */
export const getChatHistory = async (req, res) => {
  try {
    const { category, page = 1, limit = 10 } = req.query;
    const userId = req.user.userId;

    const query = { studentId: userId };
    if (category) query.category = category;

    const skip = (page - 1) * limit;
    const history = await ChatHistory.find(query)
      .select("userMessage aiResponse category helpful rating createdAt")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await ChatHistory.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        history,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error("Get chat history error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve chat history",
      error: error.message,
    });
  }
};

/**
 * @route   DELETE /api/v1/ai/history/:messageId
 * @desc    Delete chat message
 * @access  Private
 */
export const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.userId;

    const chat = await ChatHistory.findById(messageId);

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Message not found",
      });
    }

    if (chat.studentId.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized to delete this message",
      });
    }

    await ChatHistory.deleteOne({ _id: messageId });

    res.status(200).json({
      success: true,
      message: "Message deleted successfully",
    });
  } catch (error) {
    console.error("Delete message error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete message",
      error: error.message,
    });
  }
};

/**
 * @route   POST /api/v1/ai/rate/:messageId
 * @desc    Rate AI response
 * @access  Private
 */
export const rateResponse = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { rating, feedback } = req.body;
    const userId = req.user.userId;

    // Validation
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5",
      });
    }

    const chat = await ChatHistory.findById(messageId);

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Message not found",
      });
    }

    if (chat.studentId.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized to rate this message",
      });
    }

    const result = await chatGPTService.rateResponse(
      messageId,
      rating,
      feedback,
    );

    if (!result.success) {
      return res.status(500).json(result);
    }

    res.status(200).json({
      success: true,
      message: "Response rated successfully",
      data: result.data,
    });
  } catch (error) {
    console.error("Rate response error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to rate response",
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/v1/ai/statistics
 * @desc    Get AI usage statistics
 * @access  Private
 */
export const getAIStatistics = async (req, res) => {
  try {
    const userId = req.user.userId;

    const result = await chatGPTService.getChatStatistics(userId);

    if (!result.success) {
      return res.status(500).json(result);
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Get AI statistics error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve AI statistics",
      error: error.message,
    });
  }
};

/**
 * @route   POST /api/v1/ai/export
 * @desc    Export chat history
 * @access  Private
 */
export const exportConversation = async (req, res) => {
  try {
    const { format = "json" } = req.body;
    const userId = req.user.userId;

    const result = await chatGPTService.exportConversation(userId, format);

    if (!result.success) {
      return res.status(500).json(result);
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Export conversation error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to export conversation",
      error: error.message,
    });
  }
};

export default {
  sendMessage,
  getChatHistory,
  deleteMessage,
  rateResponse,
  getAIStatistics,
  exportConversation,
};
