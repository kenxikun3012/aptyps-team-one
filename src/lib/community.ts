import { z } from "zod";

// Discussion-room values of the `community_room` database enum. Posts no longer
// use rooms in the app; the column is kept and filled with DEFAULT_POST_ROOM.
export const communityRooms = [
  "career_cafe",
  "business_corner",
  "mothers_corner",
  "student_lounge",
  "womens_wellness",
  "safe_space",
  "casual_corner",
] as const;

export type CommunityRoom = (typeof communityRooms)[number];

export const DEFAULT_POST_ROOM: CommunityRoom = "casual_corner";

export const POST_PAGE_SIZE = 20;

export const postInputSchema = z.object({
  body: z.string().trim().min(1).max(2000),
  isAnonymous: z.boolean(),
});

export const commentInputSchema = z.object({
  body: z.string().trim().min(1).max(1000),
  isAnonymous: z.boolean(),
});

// Input comes from URL search params (strings or missing); junk falls back to defaults.
export const feedQuerySchema = z.object({
  q: z.string().trim().max(100).default(""),
  sort: z.enum(["newest", "liked"]).catch("newest"),
  offset: z.coerce.number().int().min(0).catch(0),
});

export const idSchema = z.string().uuid();

export type FeedQuery = z.infer<typeof feedQuerySchema>;

/** Escapes LIKE wildcards (and the escape character) so text matches literally. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

export type PostRow = {
  id: string;
  authorId: string;
  authorName: string;
  isAnonymous: boolean;
  body: string;
  createdAt: Date;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
};

export type PublicPost = {
  id: string;
  body: string;
  createdAt: string;
  author: { name: string } | null;
  isAnonymous: boolean;
  isMine: boolean;
  likeCount: number;
  likedByMe: boolean;
  commentCount: number;
};

export type CommentRow = {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  isAnonymous: boolean;
  body: string;
  createdAt: Date;
};

export type PublicComment = {
  id: string;
  postId: string;
  body: string;
  createdAt: string;
  author: { name: string } | null;
  isAnonymous: boolean;
  isMine: boolean;
};

export function toPublicPost(row: PostRow, viewerId: string | null): PublicPost {
  return {
    id: row.id,
    body: row.body,
    createdAt: row.createdAt.toISOString(),
    author: row.isAnonymous ? null : { name: row.authorName },
    isAnonymous: row.isAnonymous,
    isMine: viewerId !== null && viewerId === row.authorId,
    likeCount: row.likeCount,
    likedByMe: viewerId !== null && row.likedByMe,
    commentCount: row.commentCount,
  };
}

export function toPublicComment(row: CommentRow, viewerId: string | null): PublicComment {
  return {
    id: row.id,
    postId: row.postId,
    body: row.body,
    createdAt: row.createdAt.toISOString(),
    author: row.isAnonymous ? null : { name: row.authorName },
    isAnonymous: row.isAnonymous,
    isMine: viewerId !== null && viewerId === row.authorId,
  };
}
