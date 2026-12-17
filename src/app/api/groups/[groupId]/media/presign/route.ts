import { NextResponse } from "next/server";
import { z } from "zod";
import { createDownloadUrl, createUploadUrl } from "@/lib/storage";
import { groupError, groupIdSchema, requireGroupMember } from "@/lib/discussion-groups";

const input = z.object({ fileName: z.string().min(1).max(120), contentType: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]), size: z.number().int().positive().max(10 * 1024 * 1024) });

export async function POST(request: Request, { params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  if (!groupIdSchema.safeParse(groupId).success) return groupError("Invalid group ID", 400);
  const access = await requireGroupMember(groupId);
  if ("response" in access) return access.response;
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return groupError("Only images up to 10MB are supported", 400);
  const extension = parsed.data.contentType.split("/")[1];
  const key = `discussion-groups/${groupId}/${access.user.id}/${crypto.randomUUID()}.${extension}`;
  const uploadUrl = await createUploadUrl(key, parsed.data.contentType);
  return NextResponse.json({ key, uploadUrl, downloadUrl: await createDownloadUrl(key), expiresIn: 900 });
}
