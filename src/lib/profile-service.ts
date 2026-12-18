import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { profiles, secondaryProfiles } from "@/db/schema";
import { createDownloadUrl } from "@/lib/storage";
import { isPresetAllowedForGender, normalizeProfileSelection, toPublicIdentity } from "@/lib/profile-identity";

export async function getOwnProfiles(userId: string) {
  const db = getDb();
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  const [secondary] = await db.select().from(secondaryProfiles).where(eq(secondaryProfiles.ownerUserId, userId)).limit(1);
  return { profile, secondary };
}

export async function resolveOwnedSelection(userId: string, input: unknown) {
  const selection = normalizeProfileSelection(input);
  if (!selection) return null;
  const { profile, secondary } = await getOwnProfiles(userId);
  if (!profile) return null;
  if (selection.profileType === "secondary") {
    if (!secondary || secondary.id !== selection.secondaryProfileId || !isPresetAllowedForGender(profile.gender, secondary.avatarPreset)) return null;
    return {
      ...selection,
      identity: toPublicIdentity({
        profileType: "secondary",
        mainDisplayName: profile.displayName,
        mainAvatarUrl: null,
        secondaryDisplayName: secondary.displayName,
        secondaryAvatarPreset: secondary.avatarPreset,
      }),
    };
  }
  return {
    ...selection,
    identity: toPublicIdentity({ profileType: "main", mainDisplayName: profile.displayName, mainAvatarUrl: null }),
  };
}

export async function publicIdentityForUser(userId: string, profileType: "main" | "secondary", secondaryProfileId: string | null) {
  const { profile, secondary } = await getOwnProfiles(userId);
  if (!profile) return null;
  if (profileType === "secondary" && secondary && secondary.id === secondaryProfileId && isPresetAllowedForGender(profile.gender, secondary.avatarPreset)) {
    return toPublicIdentity({ profileType, mainDisplayName: profile.displayName, mainAvatarUrl: null, secondaryDisplayName: secondary.displayName, secondaryAvatarPreset: secondary.avatarPreset });
  }
  const avatarUrl = profile.avatarKey ? await createDownloadUrl(profile.avatarKey) : null;
  return toPublicIdentity({ profileType: "main", mainDisplayName: profile.displayName, mainAvatarUrl: avatarUrl });
}
