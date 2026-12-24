import { withTransaction } from "../../db/transaction.js";

import {
  lockSeats,
  findOccupiedSeats,
  createReservationRecord,
  createReservationItem,
  expireReservationsBatch,
} from "./reservation.repository.js";

import type {
  CreateReservationInput,
  ReservationItem,
} from "./reservation.types.js";

export class ReservationError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "ReservationError";
    this.statusCode = statusCode;
  }
}

export async function createReservation(
  input: CreateReservationInput
) {
  return withTransaction(async (client) => {
    const { userId, eventId, seatIds } = input;

    // 1. Verify that the user exists
    const user = await client.query(
      "SELECT id FROM users WHERE id = $1",
      [userId]
    );

    if (user.rows.length === 0) {
      throw new ReservationError("User not found", 404);
    }

    // 2. Verify that the event exists
    const event = await client.query(
      "SELECT id FROM events WHERE id = $1",
      [eventId]
    );

    if (event.rows.length === 0) {
      throw new ReservationError("Event not found", 404);
    }

    // 3. Acquire row-level locks
    const seats = await lockSeats(
      client,
      eventId,
      seatIds
    );

    // 4. Verify that all requested seats exist
    if (seats.length !== seatIds.length) {
      throw new ReservationError(
        "One or more seats do not exist in this event",
        404
      );
    }

    // 5. Check that the event has not started
    const bookableEvent = await client.query(
      `
        SELECT id FROM events
        WHERE id = $1
        AND starts_at > clock_timestamp()
      `,
      [eventId]
    );

    if (bookableEvent.rows.length === 0) {
      throw new ReservationError(
        "Event has already started",
        409
      );
    }

    // 6. Check whether any seats are occupied
    const occupiedSeats = await findOccupiedSeats(
      client,
      seatIds
    );

    if (occupiedSeats.length > 0) {
      throw new ReservationError(
        "One or more seats are unavailable",
        409
      );
    }

    // 7. Create the reservation
    const reservation = await createReservationRecord(
      client,
      userId,
      eventId
    );

    // 8. Create reservation items
    const items: ReservationItem[] = [];

    for (const seat of seats) {
      const item = await createReservationItem(
        client,
        reservation.id,
        eventId,
        seat
      );

      items.push(item);
    }

    // 9. Calculate total price
    const totalPricePaise = items.reduce(
      (total, item) => total + item.price_paise,
      0
    );

    return {
      reservation,
      items,
      totalPricePaise,
    };
  });
}


export async function expireReservations(
  limit: number = 100
): Promise<number[]> {
  return withTransaction(async (client) => {
    return expireReservationsBatch(client, limit);
  });
}