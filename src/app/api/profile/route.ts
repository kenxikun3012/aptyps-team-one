import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { profiles } from "@/db/schema";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { mainProfileUpdateSchema } from "@/lib/profile-identity";
import { getOwnProfiles } from "@/lib/profile-service";
import { createDownloadUrl } from "@/lib/storage";
import { isPresetAllowedForGender } from "@/lib/profile-identity";

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const { profile, secondary } = await getOwnProfiles(auth.user.id);
  if (!profile) return NextResponse.json({ error: "Profile unavailable" }, { status: 404 });
  return NextResponse.json({
    profile: { ...profile, avatarUrl: profile.avatarKey ? await createDownloadUrl(profile.avatarKey) : null },
    secondary,
  });
}

export async function PATCH(request: Request) {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;
  const parsed = mainProfileUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid profile" }, { status: 400 });
  if (parsed.data.gender) {
    const current = await getOwnProfiles(auth.user.id);
    if (current.secondary && !isPresetAllowedForGender(parsed.data.gender, current.secondary.avatarPreset)) return NextResponse.json({ error: "Update or remove your secondary profile avatar before changing gender." }, { status: 400 });
  }
  const values = { ...parsed.data, updatedAt: new Date(), bio: parsed.data.bio ?? null, professionalTitle: parsed.data.professionalTitle ?? null, phone: parsed.data.phone ?? null };
  const [profile] = await getDb().update(profiles).set(values).where(eq(profiles.userId, auth.user.id)).returning();
  if (!profile) return NextResponse.json({ error: "Profile unavailable" }, { status: 404 });
  return NextResponse.json({ profile: { ...profile, avatarUrl: profile.avatarKey ? await createDownloadUrl(profile.avatarKey) : null } });
}
