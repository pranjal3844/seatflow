import express from "express";
import { pool } from "./db/pool.js";
import eventRoutes from "./modules/events/event.routes.js";
import reservationRoutes from "./modules/reservations/reservation.routes.js";

const app = express();

// Middleware
app.use(express.json());
app.use("/reservations", reservationRoutes);
app.use("/events", eventRoutes);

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