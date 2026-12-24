import type { PoolClient } from "pg";

import type {
  LockedSeat,
  Reservation,
  ReservationItem,
} from "./reservation.types.js";

export async function lockSeats(
  client: PoolClient,
  eventId: number,
  seatIds: number[]
): Promise<LockedSeat[]> {
  const result = await client.query<LockedSeat>(
    `
      SELECT id, price_paise
      FROM seats
      WHERE event_id = $1
      AND id = ANY($2::INTEGER[])
      ORDER BY id
      FOR UPDATE
    `,
    [eventId, seatIds]
  );

  return result.rows;
}

export async function findOccupiedSeats(
  client: PoolClient,
  seatIds: number[]
): Promise<number[]> {
  const result = await client.query<{ seat_id: number }>(
    `
      SELECT seat_id
      FROM reservation_items
      WHERE seat_id = ANY($1::INTEGER[])
      AND released_at IS NULL
    `,
    [seatIds]
  );

  return result.rows.map((row) => row.seat_id);
}

export async function createReservationRecord(
  client: PoolClient,
  userId: number,
  eventId: number
): Promise<Reservation> {
  const result = await client.query<Reservation>(
    `
      INSERT INTO reservations (
        user_id,
        event_id,
        expires_at
      )
      VALUES ($1, $2, clock_timestamp() + INTERVAL '5 minutes')
      RETURNING *
    `,
    [userId, eventId]
  );

  const reservation = result.rows[0];

  if (!reservation) {
    throw new Error("Reservation creation failed");
  }

  return reservation;
}

export async function createReservationItem(
  client: PoolClient,
  reservationId: number,
  eventId: number,
  seat: LockedSeat
): Promise<ReservationItem> {
  const result = await client.query<ReservationItem>(
    `
      INSERT INTO reservation_items (
        reservation_id,
        event_id,
        seat_id,
        price_paise
      )
      VALUES ($1, $2, $3, $4)
      RETURNING reservation_id, seat_id, price_paise
    `,
    [reservationId, eventId, seat.id, seat.price_paise]
  );

  const item = result.rows[0];

  if (!item) {
    throw new Error("Reservation item creation failed");
  }

  return item;
}


export async function expireReservationsBatch(
  client: PoolClient,
  limit: number
): Promise<number[]> {
  const result = await client.query<{ id: number }>(
    `
      SELECT id
      FROM reservations
      WHERE status = 'ACTIVE'
      AND expires_at <= NOW()
      ORDER BY expires_at, id
      LIMIT $1
      FOR UPDATE SKIP LOCKED
    `,
    [limit]
  );

  const reservationIds = result.rows.map(
    (row) => row.id
  );

  if (reservationIds.length === 0) {
    return [];
  }

  await client.query(
    `
      UPDATE reservations
      SET status = 'EXPIRED'
      WHERE id = ANY($1::INTEGER[])
    `,
    [reservationIds]
  );

  await client.query(
    `
      UPDATE reservation_items
      SET released_at = NOW()
      WHERE reservation_id = ANY($1::INTEGER[])
      AND released_at IS NULL
    `,
    [reservationIds]
  );

  return reservationIds;
}