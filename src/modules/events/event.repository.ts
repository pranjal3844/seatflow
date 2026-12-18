import { pool } from "../../db/pool.js";
import type { Event, Seat } from "./event.types.js";

export async function findUpcomingEvents(): Promise<Event[]> {
  const result = await pool.query<Event>(`
    SELECT
      id,
      name,
      description,
      venue,
      starts_at,
      created_at
    FROM events
    WHERE starts_at >= NOW()
    ORDER BY starts_at ASC, id ASC
  `);

  return result.rows;
}

export async function eventExists(
  eventId: number
): Promise<boolean> {
  const result = await pool.query(
    "SELECT 1 FROM events WHERE id = $1",
    [eventId]
  );

  return result.rows.length > 0;
}

export async function findSeatsByEventId(
  eventId: number
): Promise<Seat[]> {
  const result = await pool.query<Seat>(
    `
      SELECT id, event_id, seat_number,
             price_paise, created_at
      FROM seats
      WHERE event_id = $1
      ORDER BY seat_number ASC
    `,
    [eventId]
  );

  return result.rows;
}