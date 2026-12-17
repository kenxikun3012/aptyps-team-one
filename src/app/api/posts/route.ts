import { NextResponse, type NextRequest } from "next/server";
import { feedQuerySchema, postInputSchema } from "@/lib/community";
import { createPost, listPosts } from "@/lib/community-queries";
import { getAuthenticatedUser, requireAuthenticatedUser } from "@/lib/auth/session";
import { badRequest } from "@/lib/voice-rooms";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const query = feedQuerySchema.safeParse({
    q: params.get("q") ?? undefined,
    sort: params.get("sort") ?? undefined,
    offset: params.get("offset") ?? undefined,
  });
  if (!query.success) return badRequest("Search text must be 100 characters or fewer.");

  const viewer = await getAuthenticatedUser();
  return NextResponse.json(await listPosts(query.data, viewer?.id ?? null));
}

export async function POST(request: NextRequest) {
  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;

  const parsed = postInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Please write 1 to 2000 characters.");

  const post = await createPost(parsed.data, auth.user);
  return NextResponse.json({ post }, { status: 201 });
}
