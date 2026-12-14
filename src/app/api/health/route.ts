import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";

export async function GET() {
  try {
    await db.execute(sql`SELECT 1`);
    return NextResponse.json(
      {
        status: "ok",
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
      },
    );
  } catch (error) {
    console.error("Health cehck failed:", error);

    return NextResponse.json(
      {
        status: "error",
      },
      {
        status: 503,
      },
    );
  }
}
