import { NextResponse } from "next/server";
import { publicHealthQuery, realtime } from "@/lib/realtime/server";

export async function GET() {
  try {
    const sealedQuery = await realtime.seal({ query: publicHealthQuery() });
    return NextResponse.json({ status: "ok", service: "realtime", sealedQuery });
  } catch (error) {
    console.error("Realtime health check failed", error);
    return NextResponse.json({ status: "error", service: "realtime" }, { status: 503 });
  }
}
