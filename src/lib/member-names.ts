import { inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { profiles, users } from "@/db/schema";

function formatEmailHandle(email?: string | null): string | null {
  if (!email) return null;
  const local = email.split("@")[0]?.replace(/[._-]+/g, " ").trim();
  if (!local) return null;
  return local.replace(/\b\w/g, (char) => char.toUpperCase()).slice(0, 32);
}

export async function resolveDisplayNames(userIds: readonly string[]): Promise<Record<string, string>> {
  const unique = [...new Set(userIds.filter(Boolean))];
  if (!unique.length) return {};

  const db = getDb();
  const [profileRows, userRows] = await Promise.all([
    db.select({ userId: profiles.userId, displayName: profiles.displayName })
      .from(profiles)
      .where(inArray(profiles.userId, unique)),
    db.select({ id: users.id, email: users.email })
      .from(users)
      .where(inArray(users.id, unique)),
  ]);

  const byId: Record<string, string> = {};
  for (const row of userRows) {
    const handle = formatEmailHandle(row.email);
    if (handle) byId[row.id] = handle;
  }
  for (const row of profileRows) {
    const trimmed = row.displayName.trim();
    if (trimmed) byId[row.userId] = trimmed;
  }
  for (const id of unique) {
    if (!byId[id]) byId[id] = `Member ${id.slice(0, 6)}`;
  }
  return byId;
}
