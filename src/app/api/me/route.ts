import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { getDb } from "@/db";
import { users } from "@/db/schema";

export async function GET() {
  const { data: session } = await auth.getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await getDb().insert(users).values({
    id: session.user.id,
    email: session.user.email,
  }).onConflictDoUpdate({
    target: users.id,
    set: { email: session.user.email, updatedAt: new Date() },
  });
  return NextResponse.json({ user: session.user });
}
