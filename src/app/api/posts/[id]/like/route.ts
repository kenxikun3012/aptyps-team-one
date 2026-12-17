import { NextResponse, type NextRequest } from "next/server";
import { idSchema } from "@/lib/community";
import { setLike } from "@/lib/community-queries";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { badRequest, notFound } from "@/lib/voice-rooms";

async function handle(ctx: RouteContext<"/api/posts/[id]/like">, liked: boolean) {
  const { id } = await ctx.params;
  if (!idSchema.safeParse(id).success) return badRequest("Invalid post ID");

  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;

  const result = await setLike(id, auth.user.id, liked);
  if (!result) return notFound("Post not found");
  return NextResponse.json({ likeCount: result.likeCount, likedByMe: liked });
}

export async function PUT(_request: NextRequest, ctx: RouteContext<"/api/posts/[id]/like">) {
  return handle(ctx, true);
}

export async function DELETE(_request: NextRequest, ctx: RouteContext<"/api/posts/[id]/like">) {
  return handle(ctx, false);
}
