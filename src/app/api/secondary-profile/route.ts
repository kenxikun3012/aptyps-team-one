import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { profiles, secondaryProfiles } from "@/db/schema";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { allowedPresetsForGender, isPresetAllowedForGender, secondaryProfileInputSchema } from "@/lib/profile-identity";

type Context = { user: { id: string }; profile: { gender: "female" | "male" | null } | undefined } | { response: Response };
async function context(): Promise<Context> {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth && auth.response) return { response: auth.response };
  const db = getDb();
  const [profile] = await db.select({ gender: profiles.gender }).from(profiles).where(eq(profiles.userId, auth.user.id)).limit(1);
  return { user: auth.user, profile };
}

export async function GET() {
  const auth = await context();
  if ("response" in auth) return auth.response;
  const [secondary] = await getDb().select().from(secondaryProfiles).where(eq(secondaryProfiles.ownerUserId, auth.user.id)).limit(1);
  return NextResponse.json({ secondary, allowedPresets: allowedPresetsForGender(auth.profile?.gender) });
}

export async function POST(request: Request) {
  const auth = await context();
  if ("response" in auth) return auth.response;
  if (!auth.profile?.gender) return NextResponse.json({ error: "Set your main profile gender before creating a secondary profile." }, { status: 400 });
  const parsed = secondaryProfileInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !isPresetAllowedForGender(auth.profile.gender, parsed.data.avatarPreset)) return NextResponse.json({ error: "Choose an avatar preset matching your main profile gender." }, { status: 400 });
  try {
    const [secondary] = await getDb().insert(secondaryProfiles).values({ ownerUserId: auth.user.id, ...parsed.data }).returning();
    return NextResponse.json({ secondary }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "A secondary profile already exists." }, { status: 409 });
  }
}

export async function PATCH(request: Request) {
  const auth = await context();
  if ("response" in auth) return auth.response;
  if (!auth.profile?.gender) return NextResponse.json({ error: "Set your main profile gender first." }, { status: 400 });
  const parsed = secondaryProfileInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !isPresetAllowedForGender(auth.profile.gender, parsed.data.avatarPreset)) return NextResponse.json({ error: "Choose an avatar preset matching your main profile gender." }, { status: 400 });
  const [secondary] = await getDb().update(secondaryProfiles).set({ ...parsed.data, updatedAt: new Date() }).where(eq(secondaryProfiles.ownerUserId, auth.user.id)).returning();
  if (!secondary) return NextResponse.json({ error: "Secondary profile not found." }, { status: 404 });
  return NextResponse.json({ secondary });
}
