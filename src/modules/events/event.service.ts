import {
  findUpcomingEvents,
  eventExists,
  findSeatsByEventId,
} from "./event.repository.js";

import type { Event, Seat } from "./event.types.js";

export async function getEvents(): Promise<Event[]> {
  return findUpcomingEvents();
}

export async function getEventSeats(
  eventId: number
): Promise<Seat[] | null> {
  const exists = await eventExists(eventId);

  if (!exists) {
    return null;
  }

  return findSeatsByEventId(eventId);
}