import type { Request, Response } from "express";

import {
  createReservation,
  ReservationError,
} from "./reservation.service.js";

function isPositiveId(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value > 0 &&
    value <= 2147483647
  );
}

export async function createReservationController(
  req: Request,
  res: Response
): Promise<void> {
  const { userId, eventId, seatIds } = req.body ?? {};

  if (
    !isPositiveId(userId) ||
    !isPositiveId(eventId) ||
    !Array.isArray(seatIds) ||
    seatIds.length === 0 ||
    seatIds.length > 10 ||
    !seatIds.every(isPositiveId) ||
    new Set(seatIds).size !== seatIds.length
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid reservation request",
    });

    return;
  }

  try {
    const result = await createReservation({
      userId,
      eventId,
      seatIds,
    });

    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    if (error instanceof ReservationError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });

      return;
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505" &&
      "constraint" in error &&
      error.constraint === "unique_occupied_seat"
    ) {
      res.status(409).json({
        success: false,
        message: "One or more seats are unavailable",
      });

      return;
    }

    console.error("Reservation failed:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create reservation",
    });
  }
}