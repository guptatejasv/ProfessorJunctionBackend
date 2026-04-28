import { Configuration, OpenAIApi } from "openai";
import config from "../config/index.js";
import { ChatHistory } from "../models/ChatHistory.js";

class ChatGPTService {
  constructor() {
    const configuration = new Configuration({
      apiKey: config.OPENAI_API_KEY,
    });
    this.openai = new OpenAIApi(configuration);
    this.model = config.OPENAI_MODEL;
    this.maxTokens = config.OPENAI_MAX_TOKENS;
    this.temperature = config.OPENAI_TEMPERATURE;
  }

  /**
   * Get system prompt based on context
   */
  getSystemPrompt(category = "GENERAL") {
    const prompts = {
      ACADEMIC: `You are an academic assistant helping students with their studies. 
        You provide clear explanations, help with concepts, and guide students through learning materials. 
        Keep responses concise but comprehensive. Use examples when helpful.`,

      CURRENT_AFFAIRS: `You are a current affairs expert discussing news and recent events. 
        Provide balanced perspectives, cite sources when possible, and help students understand the implications. 
        Be factual and avoid speculation.`,

      LIBRARY_ASSISTANCE: `You are a library assistant helping students with library services, resources, and policies. 
        Answer questions about opening hours, available resources, and how to use library facilities. 
        Be helpful and informative.`,

      GENERAL: `You are a helpful assistant for students. 
        Answer questions about various topics, provide study tips, and offer general guidance. 
        Keep responses clear and student-friendly.`,
    };

    return prompts[category] || prompts.GENERAL;
  }

  /**
   * Send a message to ChatGPT
   */
  async sendMessage(
    studentId,
    userMessage,
    category = "GENERAL",
    conversationHistory = [],
  ) {
    try {
      // Build messages array
      const messages = [
        {
          role: "system",
          content: this.getSystemPrompt(category),
        },
        ...conversationHistory,
        {
          role: "user",
          content: userMessage,
        },
      ];

      // Call OpenAI API
      const response = await this.openai.createChatCompletion({
        model: this.model,
        messages,
        max_tokens: this.maxTokens,
        temperature: this.temperature,
      });

      const aiResponse = response.data.choices[0].message.content;
      const tokenUsage = {
        prompt: response.data.usage.prompt_tokens,
        completion: response.data.usage.completion_tokens,
        total: response.data.usage.total_tokens,
      };

      // Save to chat history
      const chatRecord = new ChatHistory({
        studentId,
        userMessage,
        aiResponse,
        category,
        tokenUsage,
        conversationHistory: [
          ...conversationHistory,
          {
            role: "user",
            content: userMessage,
            timestamp: new Date(),
          },
          {
            role: "assistant",
            content: aiResponse,
            timestamp: new Date(),
          },
        ],
      });

      await chatRecord.save();

      return {
        success: true,
        response: aiResponse,
        messageId: chatRecord._id,
        tokenUsage,
      };
    } catch (error) {
      console.error("OpenAI API Error:", error);

      // Provide fallback response
      return {
        success: false,
        error: error.message,
        fallbackResponse: this.getFallbackResponse(category),
      };
    }
  }

  /**
   * Get conversation history for a student
   */
  async getConversationHistory(studentId, limit = 10) {
    try {
      const history = await ChatHistory.find({ studentId })
        .select("userMessage aiResponse category createdAt helpful rating")
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();

      return {
        success: true,
        history,
      };
    } catch (error) {
      console.error("Error fetching conversation history:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Provide fallback response when API fails
   */
  getFallbackResponse(category) {
    const fallbacks = {
      ACADEMIC:
        "I apologize for the temporary issue. Please try asking your question again. For now, I recommend checking your course materials or reaching out to your instructor.",
      CURRENT_AFFAIRS:
        "I cannot fetch the latest news at the moment. Please visit a news website or try again later.",
      LIBRARY_ASSISTANCE:
        "I am unable to retrieve library information right now. Please contact the library staff directly or check the library website.",
      GENERAL:
        "I apologize for the technical difficulty. Please try again in a moment.",
    };

    return fallbacks[category] || fallbacks.GENERAL;
  }

  /**
   * Rate a response
   */
  async rateResponse(messageId, rating, feedback = "") {
    try {
      const chatRecord = await ChatHistory.findByIdAndUpdate(
        messageId,
        {
          rating: Math.min(5, Math.max(1, rating)), // Ensure rating is between 1-5
          feedback,
          helpful: rating >= 4, // Consider 4-5 as helpful
        },
        { new: true },
      );

      return {
        success: true,
        message: "Response rated successfully",
        data: chatRecord,
      };
    } catch (error) {
      console.error("Error rating response:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Generate summary of current affairs article
   */
  async generateSummary(articleText) {
    try {
      const response = await this.openai.createChatCompletion({
        model: this.model,
        messages: [
          {
            role: "system",
            content:
              "You are a summarization expert. Provide a concise 2-3 sentence summary of the given text.",
          },
          {
            role: "user",
            content: `Please summarize the following article:\n\n${articleText}`,
          },
        ],
        max_tokens: 300,
        temperature: 0.7,
      });

      return {
        success: true,
        summary: response.data.choices[0].message.content,
      };
    } catch (error) {
      console.error("Error generating summary:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get chat statistics for student
   */
  async getChatStatistics(studentId) {
    try {
      const stats = await ChatHistory.aggregate([
        {
          $match: { studentId: require("mongoose").Types.ObjectId(studentId) },
        },
        {
          $group: {
            _id: "$category",
            count: { $sum: 1 },
            averageRating: { $avg: "$rating" },
            totalTokens: { $sum: "$tokenUsage.total" },
          },
        },
      ]);

      const totalChats = await ChatHistory.countDocuments({ studentId });

      return {
        success: true,
        totalChats,
        byCategory: stats,
      };
    } catch (error) {
      console.error("Error fetching chat statistics:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Export chat conversation
   */
  async exportConversation(studentId, format = "pdf") {
    try {
      const chats = await ChatHistory.find({ studentId })
        .sort({ createdAt: 1 })
        .lean();

      if (format === "json") {
        return {
          success: true,
          format: "json",
          data: chats,
        };
      }

      // For PDF, we would need a library like pdfkit
      // This is a placeholder for now
      return {
        success: true,
        format: "json",
        message:
          "PDF export requires additional setup. JSON export provided instead.",
        data: chats,
      };
    } catch (error) {
      console.error("Error exporting conversation:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

export default new ChatGPTService();
