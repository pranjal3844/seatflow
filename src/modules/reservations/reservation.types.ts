export interface CreateReservationInput {
  userId: number;
  eventId: number;
  seatIds: number[];
}

export interface Reservation {
  id: number;
  user_id: number;
  event_id: number;
  status: string;
  created_at: Date;
  expires_at: Date;
}

export interface ReservationItem {
  reservation_id: number;
  seat_id: number;
  price_paise: number;
}

export interface LockedSeat {
  id: number;
  price_paise: number;
}