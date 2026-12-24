import { pool } from "../db/pool.js";
import { withTransaction } from "../db/transaction.js";
import { randomUUID } from "node:crypto";
import { strict as assert } from "node:assert";

const REQUEST_COUNT = 50;
const API_URL = "http://localhost:3000/reservations";

async function runTest() {
  // Create fresh test data
  const testId = randomUUID();

  const fixture = await withTransaction(async (client) => {
    const eventResult = await client.query<{ id: number }>(
      `
        INSERT INTO events (name, venue, starts_at)
        VALUES ($1, 'Test Venue', NOW() + INTERVAL '7 days')
        RETURNING id
      `,
      [`Concurrency Test ${testId}`]
    );

    const eventId = eventResult.rows[0]!.id;

    const seatResult = await client.query<{ id: number }>(
      `
        INSERT INTO seats (event_id, seat_number, price_paise)
        VALUES ($1, 'A1', 50000)
        RETURNING id
      `,
      [eventId]
    );

    const seatId = seatResult.rows[0]!.id;

    const userResult = await client.query<{ id: number }>(
      `
        INSERT INTO users (name, email)
        SELECT
          'Concurrency Test User ' || n,
          $1::TEXT || '-' || n || '@example.com'
        FROM generate_series(1, $2::INTEGER) AS n
        RETURNING id
      `,
      [testId, REQUEST_COUNT]
    );

    return {
      eventId,
      seatId,
      users: userResult.rows,
    };
  });

  console.log(`Sending ${REQUEST_COUNT} concurrent requests...`);

  const start = performance.now();

  // Send concurrent requests
  const requests = fixture.users.map(async (user) => {
    try {
      const response = await fetch(API_URL, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          userId: user.id,
          eventId: fixture.eventId,
          seatIds: [fixture.seatId],
        }),

        signal: AbortSignal.timeout(15000),
      });

      await response.text();

      return response.status;
    } catch (error) {
      console.error("Request failed:", error);
      return 0;
    }
  });

  const results = await Promise.all(requests);

  const duration = performance.now() - start;

  const successful = results.filter(
    (status) => status === 201
  ).length;

  const conflicts = results.filter(
    (status) => status === 409
  ).length;

  const unexpected = REQUEST_COUNT - successful - conflicts;

  console.table({
    requests: REQUEST_COUNT,
    successful,
    conflicts,
    unexpected,
    durationMs: duration.toFixed(2),
  });

  // Verify actual database records
  const result = await pool.query<{ count: number }>(
    `
      SELECT COUNT(*)::INTEGER AS count
      FROM reservation_items
      WHERE seat_id = $1
      AND released_at IS NULL
    `,
    [fixture.seatId]
  );

  const occupiedCount = result.rows[0]!.count;

  console.log("Database seat claims:", occupiedCount);

  // Assert expected behavior
  assert.equal(successful, 1);
  assert.equal(conflicts, REQUEST_COUNT - 1);
  assert.equal(unexpected, 0);
  assert.equal(occupiedCount, 1);

  console.log("Concurrency test PASSED!");
}

runTest()
  .catch((error) => {
    console.error("Concurrency test FAILED:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });