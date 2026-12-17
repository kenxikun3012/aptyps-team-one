# Community posts — design

Date: 2026-12-17 · Branch: `kzh` · Status: draft for approval

## Intent

Turn the Community → **Posts** tab into a working feed. Signed-in members write
posts under their own name or anonymously, read everyone's posts, like them,
comment on them, and find posts with search, a room filter and a sort. This
delivers the spec's MVP goal "Community feed: read/write post, comment, like"
(spec.md §2, §5.3).

Today the tab shows one hard-coded sample post and a "Preview reply" box that
never saves anything (`src/components/atu/dashboard.tsx`).

## Goals

- Create a post: text, one discussion room, and an anonymous toggle.
- Newsfeed of everyone's posts, newest first by default.
- Like / unlike a post (one like per member), with a visible count.
- Comment on a post, also with an anonymous toggle.
- Search post and comment text; filter by room; sort by Newest or Most liked.
- Delete your own posts and comments.
- English and Burmese labels; same look as the rest of the dashboard.

## Non-goals (this round)

- Reporting, blocking and the admin moderation screen (spec §5.3/§5.7).
- The "peer advice is not professional advice" disclaimer.
- Images or files in posts; editing posts; replies to comments; notifications.
- Live updates (decided: load and refresh — see Approaches).
- Rate limiting.

## Anti-goals (failure even if it "works")

- **An anonymous author can be identified by another member.** The real author
  of an anonymous post or comment must never leave the server for anyone but
  the author themself — not in the API response, not through search, not
  through sorting or counts.
- A feed that is slow or heavy on a mobile connection.
- UI that looks bolted on rather than part of the dashboard.

## Constraints

- Next.js 16.5 App Router (read `node_modules/next/dist/docs/` before writing
  route handlers), React 19, Drizzle ORM on Neon Postgres, Neon Auth sessions.
- Server-side permission checks on every write (spec §3).
- Anonymous content stays auditable by admins (spec §5.3): the author's user id
  is stored even when hidden.
- Soft-delete user content (spec §5.7).
- Product principles: privacy in peer discussions, mobile use and slower
  connections (PRODUCT.md).

## Approaches considered

1. **Load and refresh** — API routes in the same style as `/api/rooms`; the
   feed fetches on open and after every action, plus a Refresh button.
   Light on slow connections; anonymity is enforced in one place (the
   response shape); search/filter/paging are plain SQL. Others' new posts
   appear only after a refresh or an action. **Chosen.**
2. **Live feed with Neon Realtime** (as `voice-room.tsx` does) — instant
   updates, but a persistent connection per open feed, a live stream that must
   be shaped carefully to never leak anonymous authors, and search/filter/
   sort are hard to combine with live queries. Rejected for now.
3. **Load and refresh + "N new posts" banner** polling every minute. Possible
   follow-up on top of 1 with no rework.

## Decided with the user

- Filtering = **room chips + sort** (Newest / Most liked).
- Build approach = **load and refresh**.

## Design

### What the member sees (Posts tab)

```
┌ Composer ─────────────────────────────────────────────┐
│ [ What would you like to share?                     ] │
│ Room: [Career Café ▾]          (●) Post anonymously    │
│ Posting as: Thandar  /  Anonymous Member   [ Post ]    │
└───────────────────────────────────────────────────────┘
[🔍 Search posts and comments      ]  Sort: [Newest ▾]  ⟳
(All) (Career Café) (Business Corner) (Mother’s Corner) …
┌ Post card ────────────────────────────────────────────┐
│ 👤 Anonymous Member · Business Corner · 2h ago    🗑   │
│ How do you price home-cooked meals for delivery?       │
│ ♥ 4     💬 2 comments                                  │
│  ├ Aye · 1h ago — I add 30% to ingredient cost…        │
│  └ [ Write a comment ] (○) Anonymous   [ Reply ]       │
└───────────────────────────────────────────────────────┘
                     [ Load more ]
```

- **Composer:** textarea (1–2000 chars, counter near the limit), room select
  (required, defaults to the room chip currently selected, else Career Café),
  anonymous switch, a live "Posting as …" line, Post button (disabled while
  sending). On success the textarea clears and the feed reloads from the top.
- **Toolbar:** search input (debounced ~300 ms, max 100 chars), sort select,
  Refresh button. Room chips below: "All" + the seven rooms from
  `communityRooms`; one selected at a time (`aria-pressed`). Chips scroll
  horizontally on narrow screens.
- **Post card:** author name or "Anonymous Member", room name, relative time
  (`Intl.RelativeTimeFormat` in the current language), body with line breaks
  preserved. Like button (`aria-pressed`, heart filled when liked) with count;
  comments button (`aria-expanded`) with count. Delete (own posts only) asks
  for confirmation first.
- **Comments:** expand inline, loaded on first open, oldest first. Reply box
  (1–1000 chars) with its own anonymous switch. Own comments show delete.
- **States:** loading (skeleton or "Loading…"), empty feed ("No posts yet —
  be the first"), no search results, and an inline error with a Retry button.
  Errors from writes show inline near the control and keep the typed text.
- **Likes are optimistic:** toggle immediately, roll back and show an error if
  the request fails.
- Reuses existing classes and tokens (`glass`, `detail`, `primary`,
  `secondary`, field styles, `--ink`, `--muted`, `--line`, `--accent`). New CSS
  lives in `src/app/atu.css` next to the existing `.community-*` rules,
  including mobile rules in the existing breakpoints and dark theme.

### Data (one new Drizzle migration)

- `community_room` enum: `career_cafe, business_corner, mothers_corner,
  student_lounge, womens_wellness, safe_space, casual_corner`.
- `community_posts`: `id`, `author_id → users`, `author_name` (display-name
  snapshot at posting time), `is_anonymous`, `room`, `body`, `created_at`,
  `deleted_at` (nullable). Index on `(deleted_at, created_at)` and `room`.
- `post_likes`: `id`, `post_id → posts (cascade)`, `user_id → users`,
  `created_at`; unique `(post_id, user_id)`.
- `post_comments`: `id`, `post_id → posts (cascade)`, `author_id`,
  `author_name`, `is_anonymous`, `body`, `created_at`, `deleted_at`. Index on
  `(post_id, created_at)`.

Like and comment counts are computed in the query (no stored counters).

### API (route handlers under `src/app/api/posts/`)

The two `GET` routes are open to signed-out visitors (read-only feed). All
writes require a signed-in member (reuse `requireAuthenticatedUser` from
`src/lib/voice-rooms.ts`, moved or re-exported to a shared auth helper). Input
validated with zod; errors as `{ error }` with 400/401/403/404.

| Route | Does |
|---|---|
| `GET /api/posts?q&room&sort&offset` | 20 posts per page, not deleted. `q` matches post body or a non-deleted comment body (case-insensitive, `%`/`_` escaped). `sort=newest` → `created_at desc`; `sort=liked` → like count desc, then `created_at desc`. Returns `hasMore`. |
| `POST /api/posts` | `{ body, room, isAnonymous }` → created post. |
| `DELETE /api/posts/[id]` | Author only; sets `deleted_at`. |
| `PUT /api/posts/[id]/like` / `DELETE …/like` | Like / unlike; idempotent; returns new count. |
| `GET /api/posts/[id]/comments` | Non-deleted comments, oldest first. |
| `POST /api/posts/[id]/comments` | `{ body, isAnonymous }` → created comment. |
| `DELETE /api/posts/[id]/comments/[commentId]` | Author only; soft delete. |

**Public post/comment shape** (built by one function used by every route):
`id, room, body, createdAt, author: { name } | null, isAnonymous, isMine,
likeCount, likedByMe, commentCount`. `author` is `null` when anonymous;
`author_id` is never sent. `isMine` is computed server-side so authors can
delete their own anonymous posts.

### Code layout

- `src/components/atu/community-feed.tsx` — the Posts tab (composer, toolbar,
  feed, comments). `dashboard.tsx` renders it and drops the old sample post,
  `anonymous`/`reply` state and their copy strings.
- `src/lib/community.ts` — zod schemas, the room list, and the public-shape
  mapper.
- Copy strings for EN and MY added to `src/components/atu/copy.ts`.

### Signed-out preview (`/?preview=community`)

**Decided by the user: the real feed, read-only.** Signed-out visitors see the
same feed, search, room chips, sort and comments as members. In place of the
composer they see a "Sign in to post" card linking to `/auth/sign-in`. Like,
comment and delete controls are not interactive for them: the like button and
comment box are replaced by counts and a "Sign in to like and comment" link.
`isMine` and `likedByMe` are always `false` for them.

Consequence: names of members who post publicly are visible to anyone with
the link. Anonymous posts stay anonymous exactly as for members.

## Left to the builder

- Exact Burmese wording (follow existing tone in `copy.ts`; flag anything
  uncertain for a native speaker).
- Skeleton vs text loading state; exact icon choices from lucide-react.
- Query shape for counts (subqueries vs joins), as long as one page is one
  round trip for posts.

## Calls I made (please check)

- Author name is a **snapshot** taken at posting time from the session name,
  so a later name change doesn't update old posts. Avoids depending on the
  `profiles` table, which isn't filled in yet.
- Members can **delete their own** posts and comments (soft delete); no editing.
- Comments get **their own** anonymous switch, independent of the post's.
- Search matches post and comment **text only**, not author names — simpler,
  and it can never become a way to probe who wrote an anonymous post.
- "Most liked" ranks across **all time**, not a recent window.
- Limits: post 2000 chars, comment 1000, search 100; 20 posts per page.
- No automated test runner exists in the project; verification is `tsc`,
  `eslint`, and a manual run in the browser with two accounts.
- Running the migration against your Neon database will be a separate step I
  ask you about before doing it.

## Change after build (2026-12-17): rooms removed

At the user's request, rooms are gone from the feature entirely: no room chips,
no room picker in the composer, no room tag on cards, and no `room` filter in
`GET /api/posts` (a `room` param is ignored). Posts are filtered by search and
sorted only. The `community_posts.room` column and the `community_room` enum
stay in the database to avoid another migration on the shared Neon database;
new posts store `DEFAULT_POST_ROOM` (`casual_corner`) there, and the API never
returns it.
