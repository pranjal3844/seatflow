export interface Event {
  id: number;
  name: string;
  description: string | null;
  venue: string;
  starts_at: Date;
  created_at: Date;
}

export interface Seat {
  id: number;
  event_id: number;
  seat_number: string;
  price_paise: number;
  created_at: Date;
}