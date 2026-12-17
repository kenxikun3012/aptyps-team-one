import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/server";
import { createUploadUrl } from "@/lib/storage";

const input = z.object({
  resource: z.enum(["group", "room"]),
  fileName: z.string().min(1).max(120),
  contentType: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]),
  size: z.number().int().positive().max(5 * 1024 * 1024),
});

export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Only images up to 5MB are supported" }, { status: 400 });

  const folder = parsed.data.resource === "group" ? "discussion-group-covers" : "voice-room-covers";
  const extension = parsed.data.contentType.split("/")[1];
  const key = `${folder}/${session.user.id}/${crypto.randomUUID()}.${extension}`;
  const uploadUrl = await createUploadUrl(key, parsed.data.contentType);
  return NextResponse.json({ key, uploadUrl, expiresIn: 900 });
}
