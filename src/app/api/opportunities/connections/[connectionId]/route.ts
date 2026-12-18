import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { userConnections } from "@/db/schema";
import { requireAuthenticatedUser } from "@/lib/auth/session";

const actionSchema = z.object({ action: z.enum(["accept", "decline", "cancel", "block"]) });

export async function PATCH(request: NextRequest, context: { params: Promise<{ connectionId: string }> }) {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const { connectionId } = await context.params;
  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!z.string().uuid().safeParse(connectionId).success || !parsed.success) {
    return NextResponse.json({ error: "Invalid connection action." }, { status: 400 });
  }
  const db = getDb();
  const [connection] = await db.select().from(userConnections).where(eq(userConnections.id, connectionId)).limit(1);
  if (!connection || (connection.userAId !== auth.user.id && connection.userBId !== auth.user.id)) {
    return NextResponse.json({ error: "Connection not found." }, { status: 404 });
  }

  const action = parsed.data.action;
  const isRecipient = connection.requestedById !== auth.user.id;
  if ((action === "accept" || action === "decline") && (connection.status !== "pending" || !isRecipient)) {
    return NextResponse.json({ error: "Only the recipient can respond to a pending request." }, { status: 403 });
  }
  if (action === "cancel" && (connection.status !== "pending" || connection.requestedById !== auth.user.id)) {
    return NextResponse.json({ error: "Only the requester can cancel this request." }, { status: 403 });
  }
  if (action === "block" && connection.status !== "accepted") {
    return NextResponse.json({ error: "Only an accepted connection can be blocked." }, { status: 409 });
  }
  const status = action === "accept" ? "accepted" : action === "decline" ? "declined" : action === "cancel" ? "cancelled" : "blocked";
  await db.update(userConnections).set({ status, updatedAt: new Date() }).where(eq(userConnections.id, connection.id));
  return NextResponse.json({ ok: true, status });
}
