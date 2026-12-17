import test from "node:test";
import assert from "node:assert/strict";
import {
  commentInputSchema,
  escapeLike,
  feedQuerySchema,
  postInputSchema,
  toPublicComment,
  toPublicPost,
  type CommentRow,
  type PostRow,
} from "./community.ts";

const postRow: PostRow = {
  id: "p1",
  authorId: "author-secret-id",
  authorName: "Thandar",
  isAnonymous: false,
  body: "Hello",
  createdAt: new Date("2026-01-02T03:04:05.000Z"),
  likeCount: 3,
  commentCount: 2,
  likedByMe: true,
};

const commentRow: CommentRow = {
  id: "c1",
  postId: "p1",
  authorId: "author-secret-id",
  authorName: "Thandar",
  isAnonymous: false,
  body: "Nice",
  createdAt: new Date("2026-01-02T03:04:05.000Z"),
};

test("toPublicPost does not expose a room", () => {
  assert.equal("room" in toPublicPost(postRow, null), false);
});

test("toPublicPost hides anonymous author from others", () => {
  const result = toPublicPost({ ...postRow, isAnonymous: true }, "other");
  assert.equal(result.author, null);
  assert.equal(result.isMine, false);
  const json = JSON.stringify(result);
  assert.ok(!json.includes("author-secret-id"));
  assert.ok(!json.includes("Thandar"));
});

test("toPublicPost shows named author", () => {
  const result = toPublicPost(postRow, "other");
  assert.deepEqual(result.author, { name: "Thandar" });
});

test("toPublicPost marks own anonymous post", () => {
  const result = toPublicPost({ ...postRow, isAnonymous: true }, "author-secret-id");
  assert.equal(result.isMine, true);
  assert.equal(result.author, null);
});

test("toPublicPost signed-out viewer", () => {
  const result = toPublicPost(postRow, null);
  assert.equal(result.likedByMe, false);
  assert.equal(result.isMine, false);
  assert.equal(result.createdAt, "2026-01-02T03:04:05.000Z");
});

test("toPublicComment hides anonymous author from others", () => {
  const result = toPublicComment({ ...commentRow, isAnonymous: true }, "other");
  assert.equal(result.author, null);
  assert.equal(result.isMine, false);
  const json = JSON.stringify(result);
  assert.ok(!json.includes("author-secret-id"));
  assert.ok(!json.includes("Thandar"));
});

test("toPublicComment shows named author", () => {
  const result = toPublicComment(commentRow, null);
  assert.deepEqual(result.author, { name: "Thandar" });
  assert.equal(result.isMine, false);
  assert.equal(result.createdAt, "2026-01-02T03:04:05.000Z");
});

test("toPublicComment marks own anonymous comment", () => {
  const result = toPublicComment({ ...commentRow, isAnonymous: true }, "author-secret-id");
  assert.equal(result.isMine, true);
  assert.equal(result.author, null);
});

test("escapeLike escapes wildcards and backslash", () => {
  assert.equal(escapeLike("50%_off\\"), "50\\%\\_off\\\\");
  assert.equal(escapeLike("plain"), "plain");
});

test("postInputSchema validates body and isAnonymous", () => {
  const ok = { body: "hi", isAnonymous: false };
  assert.equal(postInputSchema.safeParse({ ...ok, body: "   " }).success, false);
  assert.equal(postInputSchema.safeParse({ ...ok, body: "a".repeat(2001) }).success, false);
  assert.equal(postInputSchema.safeParse({ ...ok, body: "a".repeat(2000) }).success, true);
  assert.equal("room" in postInputSchema.parse({ ...ok, room: "safe_space" }), false);
  assert.equal(postInputSchema.safeParse({ ...ok, isAnonymous: "yes" }).success, false);
  assert.equal(postInputSchema.parse({ ...ok, body: "  hi  " }).body, "hi");
});

test("commentInputSchema enforces 1000 char limit", () => {
  assert.equal(commentInputSchema.safeParse({ body: "a".repeat(1001), isAnonymous: false }).success, false);
  assert.equal(commentInputSchema.safeParse({ body: "a".repeat(1000), isAnonymous: true }).success, true);
});

test("feedQuerySchema applies defaults", () => {
  const result = feedQuerySchema.parse({});
  assert.deepEqual(result, { q: "", sort: "newest", offset: 0 });
});

test("feedQuerySchema falls back on junk params", () => {
  const result = feedQuerySchema.parse({ sort: "foo", offset: "-3", room: "x" });
  assert.deepEqual(result, { q: "", sort: "newest", offset: 0 });
  assert.equal(feedQuerySchema.parse({ offset: "abc" }).offset, 0);
});

test("feedQuerySchema parses valid params", () => {
  const result = feedQuerySchema.parse({ offset: "40", sort: "liked", q: "  hi " });
  assert.deepEqual(result, { q: "hi", sort: "liked", offset: 40 });
});

test("feedQuerySchema rejects over-long q", () => {
  assert.equal(feedQuerySchema.safeParse({ q: "a".repeat(101) }).success, false);
});
