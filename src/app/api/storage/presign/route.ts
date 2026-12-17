import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth/server";
import { createUploadUrl } from "@/lib/storage";

const input = z.object({
  fileName: z.string().min(1).max(120),
  contentType: z.string().min(1).max(100),
});

export async function POST(request: Request) {
  const { data: session } = await auth.getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = input.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid upload details" }, { status: 400 });

  const safeName = parsed.data.fileName.replace(/[^a-zA-Z0-9._-]/g, "-");
  const key = `work-samples/${session.user.id}/${crypto.randomUUID()}-${safeName}`;
  const uploadUrl = await createUploadUrl(key, parsed.data.contentType);
  return NextResponse.json({ key, uploadUrl, expiresIn: 900 });
}
