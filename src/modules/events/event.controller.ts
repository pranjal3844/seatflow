import type { Request, Response } from "express";
import {
  getEvents,
  getEventSeats,
} from "./event.service.js";

export async function getEventsController(
  _req: Request,
  res: Response
): Promise<void> {
  try {
    const events = await getEvents();

    res.status(200).json({
      success: true,
      data: events,
    });
  } catch (error) {
    console.error("Failed to fetch events:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch events",
    });
  }
}

export async function getSeatsController(
  req: Request,
  res: Response
): Promise<void> {
  const rawId = req.params.eventId;

  if (
    typeof rawId !== "string" ||
    !/^[1-9]\d*$/.test(rawId) ||
    Number(rawId) > 2147483647
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid event ID",
    });

    return;
  }

  const eventId = Number(rawId);

  try {
    const seats = await getEventSeats(eventId);

    if (seats === null) {
      res.status(404).json({
        success: false,
        message: "Event not found",
      });

      return;
    }

    res.status(200).json({
      success: true,
      data: seats,
    });
  } catch (error) {
    console.error("Failed to fetch seats:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch seats",
    });
  }
}