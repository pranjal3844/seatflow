import { setTimeout as sleep } from "node:timers/promises";

import { pool } from "../db/pool.js";

import {
  expireReservations,
} from "../modules/reservations/reservation.service.js";

const POLL_INTERVAL_MS = 5000;
const BATCH_SIZE = 100;

let stopping = false;

process.once("SIGINT", () => {
  stopping = true;
});

process.once("SIGTERM", () => {
  stopping = true;
});

async function runWorker(): Promise<void> {
  console.log("Reservation expiration worker started");

  try {
    while (!stopping) {
      try {
        const expiredIds = await expireReservations(
          BATCH_SIZE
        );

        if (expiredIds.length > 0) {
          console.log(
            "Expired reservations:",
            expiredIds
          );
        }
      } catch (error) {
        console.error(
          "Expiration worker failed:",
          error
        );
      }

      if (!stopping) {
        await sleep(POLL_INTERVAL_MS);
      }
    }
  } finally {
    await pool.end();

    console.log("Expiration worker stopped");
  }
}

runWorker().catch((error) => {
  console.error("Worker crashed:", error);
  process.exitCode = 1;
});