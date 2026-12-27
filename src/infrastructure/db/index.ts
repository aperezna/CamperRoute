import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 10000,
  statement_timeout: 5000,
  max: 10,
});
export const db = drizzle(pool);
export async function checkDatabase(): Promise<void> { await pool.query("SELECT 1"); }
