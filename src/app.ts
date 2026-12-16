import express from "express";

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

export default app;