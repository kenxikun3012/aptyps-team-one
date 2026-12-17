# Community Posts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the sample Posts tab with a real community feed: create posts (named or anonymous, in one of seven rooms), like, comment, search, filter by room, sort.

**Architecture:** Pure, unit-tested domain module (`src/lib/community.ts`: rooms, input schemas, LIKE escaping, the anonymity-safe public mappers) → Drizzle query module (`src/lib/community-queries.ts`) → thin Next.js route handlers under `src/app/api/posts/` → one client component (`src/components/atu/community-feed.tsx`) rendered by the dashboard. Load-and-refresh, no realtime.

**Tech Stack:** Next.js 16.5 App Router route handlers, React 19, Drizzle ORM 0.45 on Neon (neon-http driver), Neon Auth, zod 4, lucide-react, Node 25 built-in test runner (`node --test`, native TS stripping — no new dependencies).

**Spec:** `docs/superpowers/specs/2026-12-17-community-posts-design.md`

## Global Constraints

- The real author id of an anonymous post/comment never appears in any API response; `author` is `null` when anonymous. Only `isMine` tells the author it is theirs.
- `GET` routes are open to signed-out visitors; every write requires a signed-in member (401 otherwise); delete requires being the author (403 otherwise).
- Soft delete only (`deleted_at`); deleted posts/comments never appear in reads or counts.
- Limits: post body 1–2000 chars (trimmed), comment 1–1000, search `q` ≤ 100, page size 20.
- Rooms (enum values, in this order, matching `communityRooms` labels in `copy.ts`): `career_cafe, business_corner, mothers_corner, student_lounge, womens_wellness, safe_space, casual_corner`.
- Sort: `newest` = `created_at desc`; `liked` = like count desc, then `created_at desc`. Default `newest`.
- Search matches post body or a non-deleted comment body, case-insensitive, text only (never author names).
- Every visible string exists in both `english` and `burmese` in `src/components/atu/copy.ts`.
- Read `node_modules/next/dist/docs/app/getting-started/route-handlers.md` before writing routes; type dynamic params with `RouteContext<'/api/posts/[id]'>`.
- No commits unless the user asks; the migration is not run against Neon without the user's yes.

## Review Focus

1. A viewer who is not the author receives an anonymous post or comment → JSON contains no author name and no author id anywhere (tested in Task 1: `toPublicPost` / `toPublicComment` anonymity tests).
2. Search text containing `%`, `_` or `\` → matched literally, not as wildcards (Task 1: `escapeLike` tests).
3. Whitespace-only or over-limit body, unknown room, non-boolean `isAnonymous` → 400 and nothing saved (Task 1: schema tests).
4. Junk query params (`sort=foo`, `offset=-3`, `offset=abc`, `room=x`) → feed still loads with defaults instead of a 500 (Task 1: `feedQuerySchema` tests).
5. Signed-out viewer → `isMine` and `likedByMe` are `false` even if the row says otherwise (Task 1: mapper tests); like/comment controls show a sign-in link (Task 5 manual check).

---

### Task 1: Domain module (rooms, schemas, escaping, public mappers)

**Files:**
- Create: `src/lib/community.ts`
- Test: `src/lib/community.test.ts`
- Modify: `package.json` (add `"test": "node --test src/**/*.test.ts"`), `tsconfig.json` (add `"allowImportingTsExtensions": true` so tests can import `./community.ts`)

**Interfaces — Produces:**
```ts
export const communityRooms: readonly ["career_cafe","business_corner","mothers_corner","student_lounge","womens_wellness","safe_space","casual_corner"];
export type CommunityRoom = (typeof communityRooms)[number];
export const POST_PAGE_SIZE = 20;
export const postInputSchema;    // { body: string(trim,1..2000), room: CommunityRoom, isAnonymous: boolean }
export const commentInputSchema; // { body: string(trim,1..1000), isAnonymous: boolean }
export const feedQuerySchema;    // { q: string(trim,≤100, default ""), room?: CommunityRoom (invalid → undefined), sort: "newest"|"liked" (invalid → "newest"), offset: int ≥0 (invalid → 0) }
export const idSchema;           // z.string().uuid()
export type FeedQuery = z.infer<typeof feedQuerySchema>;
export function escapeLike(value: string): string; // escapes \ % _ with backslash
export type PostRow = { id: string; authorId: string; authorName: string; isAnonymous: boolean; room: CommunityRoom; body: string; createdAt: Date; likeCount: number; commentCount: number; likedByMe: boolean };
export type PublicPost = { id: string; room: CommunityRoom; body: string; createdAt: string; author: { name: string } | null; isAnonymous: boolean; isMine: boolean; likeCount: number; likedByMe: boolean; commentCount: number };
export type CommentRow = { id: string; postId: string; authorId: string; authorName: string; isAnonymous: boolean; body: string; createdAt: Date };
export type PublicComment = { id: string; postId: string; body: string; createdAt: string; author: { name: string } | null; isAnonymous: boolean; isMine: boolean };
export function toPublicPost(row: PostRow, viewerId: string | null): PublicPost;
export function toPublicComment(row: CommentRow, viewerId: string | null): PublicComment;
```
`community.ts` imports only `zod` (no `@/` aliases, no DB) so `node --test` can load it.

- [ ] **Step 1: Write the failing tests** in `src/lib/community.test.ts` (`node:test`, `node:assert/strict`, import from `./community.ts`):
  - `toPublicPost hides anonymous author from others`: anonymous row, viewer `"other"` → `author === null`, `isMine === false`, and `JSON.stringify(result)` contains neither the author id nor the author name.
  - `toPublicPost shows named author`: non-anonymous → `author` deep-equals `{ name: "Thandar" }`.
  - `toPublicPost marks own anonymous post`: viewer = authorId → `isMine === true`, `author === null`.
  - `toPublicPost signed-out viewer`: viewer `null`, row `likedByMe: true` → `likedByMe === false`, `isMine === false`; `createdAt` is an ISO string.
  - Same three anonymity/isMine cases for `toPublicComment`.
  - `escapeLike`: `"50%_off\\"` → `"50\\%\\_off\\\\"`; `"plain"` unchanged.
  - `postInputSchema`: rejects `"   "`, rejects 2001 chars, accepts 2000, rejects `room: "kitchen"`, rejects `isAnonymous: "yes"`, trims `"  hi  "` → `"hi"`.
  - `commentInputSchema`: rejects 1001 chars, accepts 1000.
  - `feedQuerySchema`: `{}` → `{ q: "", sort: "newest", offset: 0 }` with `room` undefined; `{ sort: "foo", offset: "-3", room: "x" }` → sort `"newest"`, offset `0`, room undefined; `{ offset: "40", sort: "liked", room: "safe_space" }` parsed through; `q` of 101 chars → `safeParse` fails (the route returns 400).
- [ ] **Step 2: Run to verify failure.** Run: `npm test` — Expected: FAIL (cannot find module / exports missing).
- [ ] **Step 3: Implement `src/lib/community.ts`** with the interface above. For `feedQuerySchema` use `.catch()` on `room`, `sort`, `offset` so junk falls back; keep `q` strict (max 100) so over-long search is a 400.
- [ ] **Step 4: Run to verify pass.** Run: `npm test` — Expected: all pass. Run: `npm run typecheck` — Expected: no errors.

### Task 2: Database schema and migration

**Files:**
- Modify: `src/db/schema/index.ts`
- Create (generated): `drizzle/0002_*.sql`, `drizzle/meta/0002_snapshot.json`, updated `drizzle/meta/_journal.json`

**Interfaces — Produces:** `communityRoom` pgEnum (`"community_room"`, values from `communityRooms` — import the tuple from `@/lib/community`), tables `communityPosts` (`community_posts`), `postLikes` (`post_likes`), `postComments` (`post_comments`) with columns exactly as in the spec's *Data* section: `author_id`/`user_id` reference `users.id` with `onDelete: "cascade"`; `post_id` references `communityPosts.id` cascade; `body` text not null; `is_anonymous` boolean default false not null; `created_at` timestamptz default now not null; `deleted_at` timestamptz nullable. Indexes: `community_posts_feed_idx (deleted_at, created_at)`, `community_posts_room_idx (room)`, unique `post_likes_post_user_idx (post_id, user_id)`, `post_comments_post_created_idx (post_id, created_at)`.

- [ ] **Step 1: Add the enum and three tables** to `src/db/schema/index.ts`, following the style of `voiceRooms`.
- [ ] **Step 2: Generate.** Run: `npm run db:generate` — Expected: new `drizzle/0002_*.sql` containing `CREATE TYPE "public"."community_room"` and the three `CREATE TABLE`s, and nothing that alters existing tables.
- [ ] **Step 3: Typecheck.** Run: `npm run typecheck` — Expected: no errors.
- [ ] **Step 4: STOP and ask the user** to approve running `npm run db:migrate` against their Neon database. Run it only on a yes. Expected: migration `0002` applied with no errors.

### Task 3: Query module and API routes

**Files:**
- Create: `src/lib/auth/session.ts` — move `getAuthenticatedUser` and `requireAuthenticatedUser` here from `src/lib/voice-rooms.ts`; `voice-rooms.ts` re-exports them so its importers don't change.
- Create: `src/lib/community-queries.ts` (server-only; uses `getDb()`, Drizzle `sql` for counts and `ilike ... escape '\'`)
- Create: `src/app/api/posts/route.ts` (GET, POST)
- Create: `src/app/api/posts/[id]/route.ts` (DELETE)
- Create: `src/app/api/posts/[id]/like/route.ts` (PUT, DELETE)
- Create: `src/app/api/posts/[id]/comments/route.ts` (GET, POST)
- Create: `src/app/api/posts/[id]/comments/[commentId]/route.ts` (DELETE)

**Interfaces — Consumes:** everything from Task 1; tables from Task 2; `requireAuthenticatedUser(): Promise<{ user: { id: string; name: string; email: string } } | { response: NextResponse }>`, `getAuthenticatedUser(): Promise<{ id, name, email } | null>`.

**Interfaces — Produces (query module):**
```ts
listPosts(query: FeedQuery, viewerId: string | null): Promise<{ posts: PublicPost[]; hasMore: boolean }>; // fetch POST_PAGE_SIZE + 1
createPost(input: z.infer<typeof postInputSchema>, author: { id: string; name: string }): Promise<PublicPost>;
deletePost(postId: string, userId: string): Promise<"ok" | "not_found" | "forbidden">;
setLike(postId: string, userId: string, liked: boolean): Promise<{ likeCount: number } | null>; // null = post missing/deleted; insert uses onConflictDoNothing
listComments(postId: string, viewerId: string | null): Promise<PublicComment[] | null>;          // oldest first
createComment(postId: string, input: z.infer<typeof commentInputSchema>, author: { id: string; name: string }): Promise<PublicComment | null>;
deleteComment(postId: string, commentId: string, userId: string): Promise<"ok" | "not_found" | "forbidden">;
```
**Produces (HTTP, all JSON):** `GET /api/posts` → `{ posts: PublicPost[], hasMore }`; `POST /api/posts` → 201 `{ post }`; `DELETE /api/posts/:id` → `{ ok: true }`; `PUT|DELETE /api/posts/:id/like` → `{ likeCount, likedByMe }`; `GET /api/posts/:id/comments` → `{ comments }`; `POST …/comments` → 201 `{ comment }`; `DELETE …/comments/:commentId` → `{ ok: true }`. Errors `{ error: string }` with 400 (bad input or bad uuid), 401, 403, 404.

Every row leaves the server through `toPublicPost` / `toPublicComment` — no route builds a response object from a raw row. Author name = `user.name` from the session at write time.

- [ ] **Step 1: Read** `node_modules/next/dist/docs/app/getting-started/route-handlers.md` and `node_modules/next/dist/docs/app/api-reference/file-conventions/route.md`.
- [ ] **Step 2: Move the session helpers**, then run `npm run typecheck` — Expected: no errors (voice rooms unchanged).
- [ ] **Step 3: Implement `community-queries.ts`** per the interface. Search condition: `body ilike '%'||escapeLike(q)||'%' escape '\'` OR `exists (select 1 from post_comments c where c.post_id = p.id and c.deleted_at is null and c.body ilike … escape '\')`. Counts exclude deleted comments.
- [ ] **Step 4: Implement the five route files.** Parse search params with `feedQuerySchema` (400 if it fails); validate ids with `idSchema`.
- [ ] **Step 5: Verify.** Run `npm run typecheck`, `npm run lint`, `npm test` — Expected: clean. With the dev server running and the migration applied, run `curl -s "http://localhost:3000/api/posts"` → `{"posts":[],"hasMore":false}`; `curl -s -X POST http://localhost:3000/api/posts -H "content-type: application/json" -d "{}"` → status 401; `curl -s "http://localhost:3000/api/posts?sort=foo&offset=-1"` → 200.

### Task 4: Copy strings

**Files:** Modify `src/components/atu/copy.ts`.

**Interfaces — Produces** (same keys in `english` and `burmese`): `composePlaceholder, postAs(name: string): string, postAnonymously, room, postButton, posting, searchPosts, sortLabel, sortNewest, sortLiked, allRooms, refresh, like, unlike, likes(n: number): string, comments(n: number): string, showComments, hideComments, commentPlaceholder, replyButton, commentAnonymously, deletePost, deleteComment, confirmDelete, loadMore, loadingPosts, emptyFeed, noMatches, feedError, retry, actionError, signInToPost, signInToInteract, charactersLeft(n: number): string`. Reuse the existing `author` ("Anonymous Member") and `communityRooms` labels. Remove `chat`, `advice`, `message`, `post`, `anonymous` only if no other screen uses them (grep first).

- [ ] **Step 1: Add the keys** with natural English and Burmese in the tone of the existing strings; list any Burmese you're unsure of in the final report for a native speaker.
- [ ] **Step 2: Verify.** Run `npm run typecheck` — Expected: no errors (the two objects must stay the same shape).

### Task 5: Feed UI

**REQUIRED SKILL:** invoke `impeccable` before writing UI. Its inputs are `PRODUCT.md`, `DESIGN.md` and the existing `.community-*`, `.detail`, `.glass` rules in `src/app/atu.css`. Match the current look — don't redesign it.

**Files:**
- Create: `src/components/atu/community-feed.tsx` (`"use client"`)
- Modify: `src/components/atu/dashboard.tsx` — render `<CommunityFeed signedIn={!!member} name={name} />` inside the Posts panel; remove `anonymous`/`reply` state and the sample post markup.
- Modify: `src/app/atu.css` — new rules next to `.community-*`, including the existing ≤940px / ≤740px breakpoints and `[data-theme=dark]` where colours are hard-coded.

**Interfaces — Consumes:** HTTP API from Task 3; `PublicPost`, `PublicComment`, `CommunityRoom`, `communityRooms` (type-only and constant imports from `@/lib/community`); copy keys from Task 4; `useLanguage()` from `./shared`.
**Produces:** `export default function CommunityFeed(props: { signedIn: boolean; name: string }): JSX.Element`.

Behaviour (from the spec's *What the member sees*):
- Composer (signed in) or a "Sign in to post" card linking to `/auth/sign-in` (signed out). Room select defaults to the selected chip, else `career_cafe`. "Posting as" line updates live. Text kept on error.
- Toolbar: search (300 ms debounce), sort select, Refresh; room chips with `aria-pressed`, horizontally scrollable on narrow screens. Changing any of them reloads from offset 0; "Load more" appends.
- Card: name or `t.author`, room label (`t.communityRooms[communityRooms.indexOf(room)]`), relative time via `Intl.RelativeTimeFormat(document.documentElement.lang)`, body with `white-space: pre-wrap`. Like button `aria-pressed`, optimistic, rolls back with an inline error. Comments toggle `aria-expanded`, loads on first open. Delete only when `isMine`, after `confirm(t.confirmDelete)`.
- Signed out: like and comment controls replaced by counts and a `t.signInToInteract` link.
- States: loading, empty, no matches (when `q` or a room is set), error with Retry. An `aria-live="polite"` region announces load results.

- [ ] **Step 1: Invoke `impeccable`** and settle the card, composer and toolbar treatment against the existing styles.
- [ ] **Step 2: Build the component and the dashboard wiring.**
- [ ] **Step 3: Add the CSS.**
- [ ] **Step 4: Verify.** Run `npm run typecheck`, `npm run lint`, `npm test` — Expected: clean.

### Task 6: End-to-end verification

**REQUIRED SKILL:** `superpowers:verification-before-completion`.

- [ ] **Step 1: Signed out** at `/?preview=community`: the feed loads; there's a sign-in card where the composer was; likes and comments are counts plus a sign-in link; search, chips and sort work. Check at 1400px, 768px and 375px wide, in light and dark themes.
- [ ] **Step 2: Signed in** at `/dashboard` → Community. Create a named post and an anonymous one, like/unlike, comment named and anonymously, search a word that appears only in a comment, search `%`, filter by room, sort by Most liked, Load more (needs more than 20 posts), delete your own post and comment. Switch to Burmese and check the labels.
- [ ] **Step 3: Second account.** The user signs in as a different member (I don't type passwords into Neon Auth). Confirm the anonymous post shows "Anonymous Member", has no delete button, and that `GET /api/posts` in the network tab contains neither the author's name nor their id for it.
- [ ] **Step 4: Report** the results with evidence, plus any Burmese strings that need a native-speaker check.
