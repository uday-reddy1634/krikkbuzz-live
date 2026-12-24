const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const http = require("http");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

require("dotenv").config();

// Validate environment variables
const requiredEnv = [
    "MONGO_URI",
    "JWT_SECRET",
    "GEMINI_API_KEY",
    "GEMINI_MODEL"
];

for (const variable of requiredEnv) {
    if (!process.env[variable]) {
        console.error(`Missing environment variable: ${variable}`);
        process.exit(1);
    }
}

const authRoutes = require("./routes/auth");
const matchRoutes = require("./routes/matches");
const predictionRoutes = require("./routes/predictions");
const chatRoutes = require("./routes/chat");
const aiRoutes = require("./routes/ai");

const { authenticate, isAdmin } = require("./middleware/auth");
const { startSimulator } = require("./services/simulator");
const { initializeWebSocket } = require("./services/websocket");

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5000;
const isProduction = process.env.NODE_ENV === "production";

// Security middleware
app.disable("x-powered-by");
app.use(helmet());

// Allowed frontend origins
const allowedOrigins = (process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

if (!isProduction) {
    allowedOrigins.push(
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    );
}

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        const error = new Error("Origin not allowed by CORS");
        error.status = 403;
        callback(error);
    },
    methods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

// Request body size limit
app.use(express.json({ limit: "16kb" }));
// General API rate limiter
const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 300,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        message: "Too many requests. Please try again shortly."
    }
});

app.use("/api", apiLimiter);

// WebSocket server
initializeWebSocket(server);

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/predictions", predictionRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/ai", aiRoutes);

// Health check
app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
});

// Protected route
app.get("/api/protected", authenticate, (req, res) => {
    res.json({
        message: "Protected route accessed successfully",
        user: req.user
    });
});

// Admin route
app.get("/api/admin", authenticate, isAdmin, (req, res) => {
    res.json({
        message: "Admin access granted"
    });
});

// Unknown routes
app.use((req, res) => {
    res.status(404).json({
        message: "Route not found"
    });
});

// Global error handler
app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    const status = error.status || 500;

    if (status >= 500) {
        console.error("Server request failed");
    }

    res.status(status).json({
        message: status >= 500
            ? "Internal server error"
            : error.message
    });
});

// Connect MongoDB and start server
mongoose.connect(process.env.MONGO_URI)
    .then(async () => {
        console.log("MongoDB connected successfully");

        await startSimulator();

        server.listen(PORT, "0.0.0.0", () => {
            console.log(`Server running on port ${PORT}`);
            console.log(
                `Environment: ${process.env.NODE_ENV || "development"}`
            );
        });
    })
    .catch(() => {
        console.error("Backend startup failed");
        process.exit(1);
    });