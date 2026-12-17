import express from "express";
import { pool } from "./db/pool.js";

const app = express();

// Middleware
app.use(express.json());

// Health check
app.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "SeatFlow API is running"
    });
});

app.get("/ready", async (_req, res) => {
  try {
    await pool.query("SELECT 1");

    res.status(200).json({
      status: "ready",
      database: "connected",
    });
  } catch (error) {
    console.error("Database readiness check failed:", error);

    res.status(503).json({
      status: "not_ready",
      database: "disconnected",
    });
  }
});

export default app;