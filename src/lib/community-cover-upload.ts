"use client";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_SIZE = 5 * 1024 * 1024;

export async function uploadCommunityCover(file: File, resource: "group" | "room") {
  if (!ALLOWED_TYPES.has(file.type) || file.size > MAX_SIZE) {
    throw new Error("Please choose a JPG, PNG, WebP, or GIF image smaller than 5MB.");
  }

  const presignResponse = await fetch("/api/community-covers/presign", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ resource, fileName: file.name, contentType: file.type, size: file.size }),
  });
  const presignData = await presignResponse.json().catch(() => ({}));
  if (!presignResponse.ok) throw new Error(presignData.error ?? "Unable to prepare the image upload.");

  const uploadResponse = await fetch(presignData.uploadUrl, {
    method: "PUT",
    headers: { "content-type": file.type },
    body: file,
  });
  if (!uploadResponse.ok) throw new Error("Unable to upload the image. Please try again.");
  return presignData.key as string;
}
