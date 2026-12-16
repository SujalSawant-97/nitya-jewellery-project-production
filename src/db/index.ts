import { neon, Pool } from "@neondatabase/serverless";
import { drizzle as drizzleHttp } from "drizzle-orm/neon-http";
import {
  drizzle as drizzleServerless,
  type NeonDatabase,
} from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

// 1. Default stateless HTTP client (fast reads, catalog, /api/health)
const sql = neon(process.env.DATABASE_URL!);
export const db = drizzleHttp({ client: sql, schema });

// 2. Short-lived WebSocket Pool for interactive transactions (SELECT ... FOR UPDATE)
// AI helped
type TxClient = Parameters<
  Parameters<NeonDatabase<typeof schema>["transaction"]>[0]
>[0];

export async function withTransaction<T>(
  fn: (tx: TxClient) => Promise<T>,
): Promise<T> {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL! });
  const txDb = drizzleServerless({ client: pool, schema });

  try {
    return await txDb.transaction(fn);
  } finally {
    await pool.end();
  }
}
