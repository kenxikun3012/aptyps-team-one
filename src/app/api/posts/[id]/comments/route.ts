import { NextResponse, type NextRequest } from "next/server";
import { commentInputSchema, idSchema } from "@/lib/community";
import { createComment, listComments } from "@/lib/community-queries";
import { getAuthenticatedUser, requireAuthenticatedUser } from "@/lib/auth/session";
import { badRequest, notFound } from "@/lib/voice-rooms";

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/posts/[id]/comments">) {
  const { id } = await ctx.params;
  if (!idSchema.safeParse(id).success) return badRequest("Invalid post ID");

  const viewer = await getAuthenticatedUser();
  const comments = await listComments(id, viewer?.id ?? null);
  if (!comments) return notFound("Post not found");
  return NextResponse.json({ comments });
}

export async function POST(request: NextRequest, ctx: RouteContext<"/api/posts/[id]/comments">) {
  const { id } = await ctx.params;
  if (!idSchema.safeParse(id).success) return badRequest("Invalid post ID");

  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;

  const parsed = commentInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return badRequest("Please write a comment of 1 to 1000 characters.");

  const comment = await createComment(id, parsed.data, auth.user);
  if (!comment) return notFound("Post not found");
  return NextResponse.json({ comment }, { status: 201 });
}
