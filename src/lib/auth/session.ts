import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/server";
import { getDb } from "@/db";
import { users } from "@/db/schema";

const userIdSchema = z.string().uuid();

export async function getAuthenticatedUser() {
  const { data: session } = await auth.getSession();
  if (!session?.user?.id) return null;

  const userId = userIdSchema.safeParse(session.user.id);
  if (!userId.success) return null;
  return { id: userId.data, name: session.user.name || "Member", email: session.user.email };
}

export async function requireAuthenticatedUser() {
  const user = await getAuthenticatedUser();
  if (!user) return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) } as const;

  await getDb().insert(users).values({
    id: user.id,
    email: user.email,
  }).onConflictDoUpdate({
    target: users.id,
    set: { email: user.email, updatedAt: new Date() },
  });

  return { user } as const;
}
