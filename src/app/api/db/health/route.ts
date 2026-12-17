import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";

export async function GET() {
  try {
    const result = await getDb().execute(sql`select 1 as ok`);
    return NextResponse.json({ status: "ok", service: "postgres", result: result.rows[0] });
  } catch (error) {
    console.error("Database health check failed", error);
    return NextResponse.json({ status: "error", service: "postgres" }, { status: 503 });
  }
}
