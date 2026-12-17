import { NextResponse } from "next/server";
import { z } from "zod";
import { createDownloadUrl } from "@/lib/storage";
import { groupError, groupIdSchema, requireGroupMember } from "@/lib/discussion-groups";

const keySchema = z.string().regex(/^discussion-groups\/[0-9a-f-]+\/[0-9a-f-]+\/[0-9a-f-]+\.(jpeg|png|webp|gif)$/);

export async function GET(request: Request, { params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  if (!groupIdSchema.safeParse(groupId).success) return groupError("Invalid group ID", 400);
  const access = await requireGroupMember(groupId);
  if ("response" in access) return access.response;
  const key = new URL(request.url).searchParams.get("key") ?? "";
  if (!keySchema.safeParse(key).success || !key.startsWith(`discussion-groups/${groupId}/`)) return groupError("Invalid image", 400);
  return NextResponse.json({ url: await createDownloadUrl(key), expiresIn: 900 });
}
