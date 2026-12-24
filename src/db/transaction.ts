import type { PoolClient } from "pg";
import { pool } from "./pool.js";

export async function withTransaction<T>(
  operation: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  let destroyConnection = false;

  try {
    await client.query(
      "BEGIN ISOLATION LEVEL READ COMMITTED"
    );

    const result = await operation(client);

    await client.query("COMMIT");

    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      destroyConnection = true;

      console.error(
        "Transaction rollback failed:",
        rollbackError
      );
    }

    throw error;
  } finally {
    client.release(destroyConnection);
  }
}
