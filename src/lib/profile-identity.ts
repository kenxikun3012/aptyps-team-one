import { z } from "zod";

export const PROFILE_GENDERS = ["female", "male"] as const;
export type ProfileGender = (typeof PROFILE_GENDERS)[number];

export const FEMALE_AVATAR_PRESETS = ["female-01", "female-02", "female-03"] as const;
export const MALE_AVATAR_PRESETS = ["male-01", "male-02"] as const;
export const ALL_AVATAR_PRESETS = [...FEMALE_AVATAR_PRESETS, ...MALE_AVATAR_PRESETS] as const;
export type AvatarPreset = (typeof ALL_AVATAR_PRESETS)[number];

export const MAX_PROFILE_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

export const profileGenderSchema = z.enum(PROFILE_GENDERS);
export const profileTypeSchema = z.enum(["main", "secondary"]);
export const profileSelectionSchema = z.object({
  profileType: profileTypeSchema.default("main"),
  secondaryProfileId: z.string().uuid().nullable().optional(),
});

export const mainProfileUpdateSchema = z.object({
  displayName: z.string().trim().min(2, "Display name must be at least 2 characters.").max(80),
  bio: z.string().trim().max(500).nullable().optional(),
  professionalTitle: z.string().trim().max(100).nullable().optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  gender: profileGenderSchema.optional(),
  preferredLanguage: z.enum(["en", "my"]).optional(),
  visibility: z.enum(["public", "members_only", "private"]).optional(),
});

export const secondaryProfileInputSchema = z.object({
  displayName: z.string().trim().min(2, "Display name must be at least 2 characters.").max(80),
  avatarPreset: z.string().trim().min(1),
});

export function allowedPresetsForGender(gender: ProfileGender | null | undefined): readonly AvatarPreset[] {
  if (gender === "female") return FEMALE_AVATAR_PRESETS;
  if (gender === "male") return MALE_AVATAR_PRESETS;
  return [];
}

export function isPresetAllowedForGender(
  gender: ProfileGender | null | undefined,
  preset: string,
): preset is AvatarPreset {
  return (allowedPresetsForGender(gender) as readonly string[]).includes(preset);
}

export type DetectedImage = {
  ext: "jpg" | "png" | "webp";
  contentType: "image/jpeg" | "image/png" | "image/webp";
};

/** Inspects file magic bytes; never trusts client-supplied MIME types or extensions. */
export function detectImageFormat(bytes: Uint8Array): DetectedImage | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: "jpg", contentType: "image/jpeg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ext: "png", contentType: "image/png" };
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: "webp", contentType: "image/webp" };
  }

  return null;
}

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function buildProfileAvatarKey(userId: string, ext: DetectedImage["ext"]): string {
  if (!uuidRegex.test(userId)) throw new Error("Invalid user ID");
  return `profiles/${userId}/${crypto.randomUUID()}.${ext}`;
}

export function isValidProfileAvatarKey(key: string, userId: string): boolean {
  if (!uuidRegex.test(userId)) return false;
  const pattern = new RegExp(`^profiles/${userId}/[0-9a-f-]{36}\\.(jpg|png|webp)$`, "i");
  return pattern.test(key);
}

export function normalizeProfileSelection(input: unknown) {
  const parsed = profileSelectionSchema.safeParse(input ?? {});
  if (!parsed.success) return null;
  if (parsed.data.profileType === "main") return { profileType: "main" as const, secondaryProfileId: null };
  if (!parsed.data.secondaryProfileId) return null;
  return { profileType: "secondary" as const, secondaryProfileId: parsed.data.secondaryProfileId };
}

export type PublicIdentity = {
  displayName: string;
  avatarUrl: string | null;
  avatarPreset: string | null;
  profileType: "main" | "secondary";
};

export function toPublicIdentity(input: {
  profileType: "main" | "secondary";
  mainDisplayName: string;
  mainAvatarUrl: string | null;
  secondaryDisplayName?: string | null;
  secondaryAvatarPreset?: string | null;
}): PublicIdentity {
  if (input.profileType === "secondary" && input.secondaryDisplayName) {
    return {
      displayName: input.secondaryDisplayName,
      avatarUrl: null,
      avatarPreset: input.secondaryAvatarPreset ?? null,
      profileType: "secondary",
    };
  }
  return {
    displayName: input.mainDisplayName,
    avatarUrl: input.mainAvatarUrl,
    avatarPreset: null,
    profileType: "main",
  };
}
