import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { profiles } from "@/db/schema";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { buildProfileAvatarKey, detectImageFormat, MAX_PROFILE_PHOTO_BYTES } from "@/lib/profile-identity";
import { deleteObject, createDownloadUrl, uploadBuffer } from "@/lib/storage";

export async function POST(request: Request) {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Please choose an image." }, { status: 400 });
  if (file.size > MAX_PROFILE_PHOTO_BYTES) return NextResponse.json({ error: "Profile photos must be 5 MB or smaller." }, { status: 400 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const detected = detectImageFormat(bytes);
  if (!detected) return NextResponse.json({ error: "Only JPG, PNG, or WEBP images are supported." }, { status: 400 });
  const db = getDb();
  const [current] = await db.select({ avatarKey: profiles.avatarKey }).from(profiles).where(eq(profiles.userId, auth.user.id)).limit(1);
  if (!current) return NextResponse.json({ error: "Profile unavailable" }, { status: 404 });
  const key = buildProfileAvatarKey(auth.user.id, detected.ext);
  await uploadBuffer(key, bytes, detected.contentType);
  await db.update(profiles).set({ avatarKey: key, updatedAt: new Date() }).where(eq(profiles.userId, auth.user.id));
  if (current.avatarKey) await deleteObject(current.avatarKey).catch(() => undefined);
  return NextResponse.json({ avatarUrl: await createDownloadUrl(key), avatarKey: key });
}

export async function DELETE() {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const db = getDb();
  const [current] = await db.select({ avatarKey: profiles.avatarKey }).from(profiles).where(eq(profiles.userId, auth.user.id)).limit(1);
  await db.update(profiles).set({ avatarKey: null, updatedAt: new Date() }).where(eq(profiles.userId, auth.user.id));
  if (current?.avatarKey) await deleteObject(current.avatarKey).catch(() => undefined);
  return new NextResponse(null, { status: 204 });
}
