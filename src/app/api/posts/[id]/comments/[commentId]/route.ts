import { NextResponse, type NextRequest } from "next/server";
import { idSchema } from "@/lib/community";
import { deleteComment } from "@/lib/community-queries";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { badRequest, forbidden, notFound } from "@/lib/voice-rooms";

export async function DELETE(_request: NextRequest, ctx: RouteContext<"/api/posts/[id]/comments/[commentId]">) {
  const { id, commentId } = await ctx.params;
  if (!idSchema.safeParse(id).success || !idSchema.safeParse(commentId).success) {
    return badRequest("Invalid post or comment ID");
  }

  const auth = await requireAuthenticatedUser();
  if ("response" in auth) return auth.response;

  const result = await deleteComment(id, commentId, auth.user.id);
  if (result === "not_found") return notFound("Comment not found");
  if (result === "forbidden") return forbidden("You can only delete your own comments");
  return NextResponse.json({ ok: true });
}
