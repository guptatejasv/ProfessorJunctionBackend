import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import compression from "compression";
import rateLimit from "express-rate-limit";
import "express-async-errors";

import config from "./config/index.js";
import { connectDB } from "./config/database.js";
import { errorHandler } from "./middleware/errorHandler.js";

// Import routes
import authRoutes from "./routes/auth.js";
import studentRoutes from "./routes/student.js";
import attendanceRoutes from "./routes/attendance.js";
import aiRoutes from "./routes/ai.js";
import currentAffairsRoutes from "./routes/currentAffairs.js";
import adminRoutes from "./routes/admin.js";
const app = express();

// ===== Security Middleware =====
app.use(helmet());
app.use(
  cors({
    origin: config.CORS_ORIGIN.split(","),
    credentials: true,
  }),
);

// ===== Rate Limiting =====
const limiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_MAX_REQUESTS,
  message: "Too many requests from this IP, please try again later.",
  standardHeaders: true,
  legacyHeaders: false,
});

app.use("/api/", limiter);

// ===== Body Parser Middleware =====
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// ===== Compression Middleware =====
app.use(compression());

// ===== Logging Middleware =====
app.use(morgan("combined"));

// ===== Request ID Middleware =====
app.use((req, res, next) => {
  req.id = require("uuid").v4();
  res.setHeader("X-Request-ID", req.id);
  next();
});

// ===== Routes =====
app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is running",
    timestamp: new Date(),
    environment: config.NODE_ENV,
  });
});

// API Routes
app.use(`/api/${config.API_VERSION}/auth`, authRoutes);
app.use(`/api/${config.API_VERSION}/students`, studentRoutes);
app.use(`/api/${config.API_VERSION}/attendance`, attendanceRoutes);
app.use(`/api/${config.API_VERSION}/ai`, aiRoutes);
app.use(`/api/${config.API_VERSION}/current-affairs`, currentAffairsRoutes);
app.use(`/api/${config.API_VERSION}/admin`, adminRoutes);

// ===== 404 Handler =====
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
    path: req.originalUrl,
  });
});

// ===== Error Handling Middleware =====
app.use(errorHandler);

// ===== Server Startup =====
const startServer = async () => {
  try {
    // Connect to database
    await connectDB();

    const PORT = config.PORT || 5000;
    const server = app.listen(PORT, () => {
      console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║    🚀 Professor Junction Backend Server                  ║
║    ✓ Server running on port ${PORT}                    ║
║    ✓ Environment: ${config.NODE_ENV.toUpperCase()}                         ║
║    ✓ Database: Connected                                ║
║    ✓ API Base: http://localhost:${PORT}/api/${config.API_VERSION}          ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
      `);
    });

    // Graceful shutdown
    process.on("SIGTERM", () => {
      console.log("SIGTERM signal received: closing HTTP server");
      server.close(() => {
        console.log("HTTP server closed");
        process.exit(0);
      });
    });

    process.on("SIGINT", () => {
      console.log("SIGINT signal received: closing HTTP server");
      server.close(() => {
        console.log("HTTP server closed");
        process.exit(0);
      });
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
};

export default app;

// Start server if this is the main module
if (import.meta.url === `file://${process.argv[1]}`) {
  startServer();
}
