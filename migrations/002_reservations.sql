BEGIN;

ALTER TABLE seats
ADD CONSTRAINT seats_id_event_unique
UNIQUE (id, event_id);

CREATE TABLE reservations (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id INTEGER NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    event_id INTEGER NOT NULL
        REFERENCES events(id) ON DELETE RESTRICT,

    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
        CHECK (
            status IN (
                'ACTIVE',
                'CONFIRMED',
                'EXPIRED',
                'CANCELLED'
            )
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    expires_at TIMESTAMPTZ NOT NULL,

    CHECK (expires_at > created_at),

    UNIQUE (id, event_id)
);

CREATE TABLE reservation_items (
    reservation_id INTEGER NOT NULL,
    event_id INTEGER NOT NULL,
    seat_id INTEGER NOT NULL,

    price_paise INTEGER NOT NULL
        CHECK (price_paise >= 0),

    released_at TIMESTAMPTZ,

    PRIMARY KEY (reservation_id, seat_id),

    FOREIGN KEY (reservation_id, event_id)
        REFERENCES reservations(id, event_id)
        ON DELETE RESTRICT,

    FOREIGN KEY (seat_id, event_id)
        REFERENCES seats(id, event_id)
        ON DELETE RESTRICT
);

CREATE UNIQUE INDEX unique_occupied_seat
ON reservation_items (seat_id)
WHERE released_at IS NULL;

CREATE INDEX idx_reservations_expiration
ON reservations (expires_at)
WHERE status = 'ACTIVE';

COMMIT;