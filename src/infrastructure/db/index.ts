import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 1000, max: 1 });
export const db = drizzle(pool);
export async function checkDatabase(): Promise<void> { await pool.query("SELECT 1"); }
