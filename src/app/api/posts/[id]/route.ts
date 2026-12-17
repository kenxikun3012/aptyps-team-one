import { NextResponse, type NextRequest } from "next/server";
import { idSchema } from "@/lib/community";
import { deletePost } from "@/lib/community-queries";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { badRequest, forbidden, notFound } from "@/lib/voice-rooms";

export async function DELETE(_request: NextRequest, ctx: RouteContext<"/api/posts/[id]">) {
  const { id } = await ctx.params;
  if (!idSchema.safeParse(id).success) return badRequest("Invalid post ID");

  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;

  const result = await deletePost(id, auth.user.id);
  if (result === "not_found") return notFound("Post not found");
  if (result === "forbidden") return forbidden("You can only delete your own posts");
  return NextResponse.json({ ok: true });
}
