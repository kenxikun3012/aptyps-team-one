// Server-only: talks to the database. Every row leaves through toPublicPost / toPublicComment.
import { and, asc, desc, eq, getTableName, isNull, sql, type AnyColumn, type SQL, type Table } from "drizzle-orm";
import type { z } from "zod";
import { getDb } from "@/db";
import { communityPosts, postComments, postLikes } from "@/db/schema";
import {
  DEFAULT_POST_ROOM,
  POST_PAGE_SIZE,
  escapeLike,
  toPublicComment,
  toPublicPost,
  type FeedQuery,
  type PublicComment,
  type PublicPost,
  type commentInputSchema,
  type postInputSchema,
} from "@/lib/community";

type Author = { id: string; name: string };
type DeleteResult = "ok" | "not_found" | "forbidden";

// Drizzle drops the table name from columns in the select list of a single-table query,
// which makes correlated subqueries ambiguous ("id" = "id"). Always qualify explicitly.
function ref(table: Table, column: AnyColumn): SQL {
  return sql`${sql.identifier(getTableName(table))}.${sql.identifier(column.name)}`;
}

const postId = ref(communityPosts, communityPosts.id);

const likeCount = sql<number>`(select count(*) from ${postLikes} where ${ref(postLikes, postLikes.postId)} = ${postId})`.mapWith(Number);

const commentCount = sql<number>`(select count(*) from ${postComments} where ${ref(postComments, postComments.postId)} = ${postId} and ${ref(postComments, postComments.deletedAt)} is null)`.mapWith(Number);

function likedByMe(viewerId: string | null) {
  if (!viewerId) return sql<boolean>`false`.mapWith(Boolean);
  return sql<boolean>`exists (select 1 from ${postLikes} where ${ref(postLikes, postLikes.postId)} = ${postId} and ${ref(postLikes, postLikes.userId)} = ${viewerId})`.mapWith(Boolean);
}

/** Post body or a non-deleted comment body contains q, case-insensitive, wildcards matched literally. */
function searchCondition(q: string): SQL {
  const pattern = `%${escapeLike(q)}%`;
  return sql`(${ref(communityPosts, communityPosts.body)} ilike ${pattern} escape '\\' or exists (select 1 from ${postComments} where ${ref(postComments, postComments.postId)} = ${postId} and ${ref(postComments, postComments.deletedAt)} is null and ${ref(postComments, postComments.body)} ilike ${pattern} escape '\\'))`;
}

async function isActivePost(postId: string): Promise<boolean> {
  const [post] = await getDb().select({ id: communityPosts.id }).from(communityPosts)
    .where(and(eq(communityPosts.id, postId), isNull(communityPosts.deletedAt))).limit(1);
  return Boolean(post);
}

export async function listPosts(query: FeedQuery, viewerId: string | null): Promise<{ posts: PublicPost[]; hasMore: boolean }> {
  const conditions: SQL[] = [isNull(communityPosts.deletedAt)];
  if (query.q) conditions.push(searchCondition(query.q));

  const order = query.sort === "liked"
    ? [desc(likeCount), desc(communityPosts.createdAt), desc(communityPosts.id)]
    : [desc(communityPosts.createdAt), desc(communityPosts.id)];

  const rows = await getDb().select({
    id: communityPosts.id,
    authorId: communityPosts.authorId,
    authorName: communityPosts.authorName,
    isAnonymous: communityPosts.isAnonymous,
    body: communityPosts.body,
    createdAt: communityPosts.createdAt,
    likeCount,
    commentCount,
    likedByMe: likedByMe(viewerId),
  }).from(communityPosts)
    .where(and(...conditions))
    .orderBy(...order)
    .limit(POST_PAGE_SIZE + 1)
    .offset(query.offset);

  return {
    posts: rows.slice(0, POST_PAGE_SIZE).map((row) => toPublicPost(row, viewerId)),
    hasMore: rows.length > POST_PAGE_SIZE,
  };
}

export async function createPost(input: z.infer<typeof postInputSchema>, author: Author): Promise<PublicPost> {
  const [row] = await getDb().insert(communityPosts).values({
    authorId: author.id,
    authorName: author.name,
    isAnonymous: input.isAnonymous,
    room: DEFAULT_POST_ROOM,
    body: input.body,
  }).returning();
  return toPublicPost({ ...row, likeCount: 0, commentCount: 0, likedByMe: false }, author.id);
}

export async function deletePost(postId: string, userId: string): Promise<DeleteResult> {
  const db = getDb();
  const [post] = await db.select({ authorId: communityPosts.authorId }).from(communityPosts)
    .where(and(eq(communityPosts.id, postId), isNull(communityPosts.deletedAt))).limit(1);
  if (!post) return "not_found";
  if (post.authorId !== userId) return "forbidden";

  await db.update(communityPosts).set({ deletedAt: new Date() })
    .where(and(eq(communityPosts.id, postId), isNull(communityPosts.deletedAt)));
  return "ok";
}

export async function setLike(postId: string, userId: string, liked: boolean): Promise<{ likeCount: number } | null> {
  if (!(await isActivePost(postId))) return null;
  const db = getDb();

  if (liked) {
    await db.insert(postLikes).values({ postId, userId }).onConflictDoNothing();
  } else {
    await db.delete(postLikes).where(and(eq(postLikes.postId, postId), eq(postLikes.userId, userId)));
  }

  const [count] = await db.select({ value: sql<number>`count(*)`.mapWith(Number) })
    .from(postLikes).where(eq(postLikes.postId, postId));
  return { likeCount: count?.value ?? 0 };
}

export async function listComments(postId: string, viewerId: string | null): Promise<PublicComment[] | null> {
  if (!(await isActivePost(postId))) return null;

  const rows = await getDb().select({
    id: postComments.id,
    postId: postComments.postId,
    authorId: postComments.authorId,
    authorName: postComments.authorName,
    isAnonymous: postComments.isAnonymous,
    body: postComments.body,
    createdAt: postComments.createdAt,
  }).from(postComments)
    .where(and(eq(postComments.postId, postId), isNull(postComments.deletedAt)))
    .orderBy(asc(postComments.createdAt), asc(postComments.id));

  return rows.map((row) => toPublicComment(row, viewerId));
}

export async function createComment(
  postId: string,
  input: z.infer<typeof commentInputSchema>,
  author: Author,
): Promise<PublicComment | null> {
  if (!(await isActivePost(postId))) return null;

  const [row] = await getDb().insert(postComments).values({
    postId,
    authorId: author.id,
    authorName: author.name,
    isAnonymous: input.isAnonymous,
    body: input.body,
  }).returning();
  return toPublicComment(row, author.id);
}

export async function deleteComment(postId: string, commentId: string, userId: string): Promise<DeleteResult> {
  if (!(await isActivePost(postId))) return "not_found";
  const db = getDb();

  const [comment] = await db.select({ authorId: postComments.authorId }).from(postComments)
    .where(and(
      eq(postComments.id, commentId),
      eq(postComments.postId, postId),
      isNull(postComments.deletedAt),
    )).limit(1);
  if (!comment) return "not_found";
  if (comment.authorId !== userId) return "forbidden";

  await db.update(postComments).set({ deletedAt: new Date() })
    .where(and(eq(postComments.id, commentId), isNull(postComments.deletedAt)));
  return "ok";
}
