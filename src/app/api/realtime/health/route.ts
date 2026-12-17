import { NextResponse } from "next/server";
import { publicHealthQuery, realtime } from "@/lib/realtime/server";

export async function GET() {
  try {
    await realtime.seal({ query: publicHealthQuery() });
    return NextResponse.json({ status: "ok", service: "realtime" });
  } catch (error) {
    console.error("Realtime health check failed", error);
    return NextResponse.json({ status: "error", service: "realtime" }, { status: 503 });
  }
}
