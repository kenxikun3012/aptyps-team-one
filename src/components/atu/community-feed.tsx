"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { Heart, LogIn, MessageCircle, RefreshCw, Search, Trash, UserRound, VenetianMask, WifiOff } from "lucide-react";
import type { PublicComment, PublicPost } from "@/lib/community";
import { burmese, type english } from "./copy";
import { setConnection, useLanguage, useOnline } from "./shared";

type Copy = typeof english;
export type OpenProfile = (author: { name: string; isMine: boolean }) => void;
type Sort = "newest" | "liked";
// savedAt: set when the service worker answered from this device's saved copy (offline).
type FeedState = {
  status: "loading" | "ready" | "error" | "unsaved";
  posts: PublicPost[];
  hasMore: boolean;
  loadedAt: number;
  savedAt: string | null;
};

const POST_LIMIT = 2000;
const COMMENT_LIMIT = 1000;
const SHOW_COUNTER_AT = 200;

class ApiError extends Error {
  constructor(readonly status: number) {
    super(`Request failed with ${status}`);
  }
}

// Status 0: the request never reached the server (no connection).
const OFFLINE = 0;

// null = no error, "auth" = the session expired, "offline" = no connection, "failed" = anything else.
type ActionFailure = null | "auth" | "offline" | "failed";

function failureOf(error: unknown): ActionFailure {
  if (!(error instanceof ApiError)) return "failed";
  return error.status === 401 ? "auth" : error.status === OFFLINE ? "offline" : "failed";
}

/** Reads what the service worker says about a response and updates the shared connection state. */
function checkSaved(response: Response) {
  if (response.headers.get("x-atu-offline")) {
    setConnection(false);
    throw new ApiError(OFFLINE);
  }
  const savedAt = response.headers.get("x-atu-saved-at");
  setConnection(!savedAt);
  return savedAt;
}

async function request(url: string, init?: RequestInit) {
  try {
    return await fetch(url, init);
  } catch (error) {
    if (init?.signal?.aborted) throw error;
    setConnection(false);
    throw new ApiError(OFFLINE);
  }
}

function ActionError({ failure, t, className }: { failure: ActionFailure; t: Copy; className?: string }) {
  if (!failure) return null;
  return (
    <p role="alert" className={className}>
      {failure === "auth" ? <Link href="/auth/sign-in">{t.signInToInteract}</Link> : failure === "offline" ? t.offlineAction : t.actionError}
    </p>
  );
}

async function send<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await request(url, {
    ...init,
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
  });
  checkSaved(response);
  if (!response.ok) throw new ApiError(response.status);
  return response.json() as Promise<T>;
}

function savedTime(iso: string, locale: string) {
  const date = new Date(iso);
  const sameDay = date.toDateString() === new Date().toDateString();
  try {
    return date.toLocaleString(locale, sameDay ? { hour: "numeric", minute: "2-digit" } : { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return date.toLocaleString();
  }
}

function feedUrl(search: string, sort: Sort, offset: number) {
  const params = new URLSearchParams({ sort, offset: String(offset) });
  if (search) params.set("q", search);
  return `/api/posts?${params}`;
}

const timeUnits: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["week", 604_800],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
];

function relativeTime(iso: string, now: number, locale: string) {
  const date = new Date(iso);
  // Clock skew can put a fresh post slightly in the future; show it as "now".
  const seconds = Math.min(0, (date.getTime() - now) / 1000);
  try {
    const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    for (const [unit, size] of timeUnits) {
      if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit);
    }
    return format.format(0, "second");
  } catch {
    return date.toLocaleDateString();
  }
}

export default function CommunityFeed({ signedIn, name, onOpenProfile }: { signedIn: boolean; name: string; onOpenProfile: OpenProfile }) {
  const t = useLanguage();
  // Follows the language toggle in the same render; <html lang> is only updated after an effect.
  const locale = t === burmese ? "my" : "en";

  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<Sort>("newest");
  const [reloadKey, setReloadKey] = useState(0);
  const [feed, setFeed] = useState<FeedState>({ status: "loading", posts: [], hasMore: false, loadedAt: 0, savedAt: null });
  const online = useOnline();
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState(false);
  const [posted, setPosted] = useState(false);
  const generation = useRef(0);
  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Every filter change starts a new generation; responses from older ones are dropped.
  useEffect(() => {
    const current = ++generation.current;
    const controller = new AbortController();
    let savedAt: string | null = null;
    request(feedUrl(search, sort, 0), { signal: controller.signal })
      .then(response => {
        savedAt = checkSaved(response);
        if (!response.ok) throw new ApiError(response.status);
        return response.json() as Promise<{ posts: PublicPost[]; hasMore: boolean }>;
      })
      .then(data => {
        if (current !== generation.current) return;
        setFeed({ status: "ready", posts: data.posts, hasMore: data.hasMore, loadedAt: Date.now(), savedAt });
        setLoadingMore(false);
        setMoreError(false);
      })
      .catch(error => {
        if (controller.signal.aborted || current !== generation.current) return;
        const unsaved = error instanceof ApiError && error.status === OFFLINE;
        setFeed(previous => ({ ...previous, status: unsaved ? "unsaved" : "error" }));
      });
    return () => controller.abort();
  }, [search, sort, reloadKey]);

  useEffect(() => () => clearTimeout(debounce.current), []);

  function markLoading() {
    setPosted(false);
    setFeed(previous => ({ ...previous, status: "loading" }));
  }

  function changeQuery(value: string) {
    setQuery(value);
    clearTimeout(debounce.current);
    debounce.current = setTimeout(() => {
      const next = value.trim();
      if (next === search) return;
      markLoading();
      setSearch(next);
    }, 300);
  }

  function changeSort(next: Sort) {
    markLoading();
    setSort(next);
  }

  function reload() {
    markLoading();
    setReloadKey(key => key + 1);
  }

  // A new post only shows on the first page of the unsearched newest feed, so go there.
  function handlePosted() {
    clearTimeout(debounce.current);
    markLoading();
    setQuery("");
    setSearch("");
    setSort("newest");
    setReloadKey(key => key + 1);
    setPosted(true);
  }

  async function loadMore() {
    const current = generation.current;
    setLoadingMore(true);
    setMoreError(false);
    try {
      const data = await send<{ posts: PublicPost[]; hasMore: boolean }>(feedUrl(search, sort, feed.posts.length));
      if (current !== generation.current) return;
      setFeed(previous => {
        // New posts can shift offsets; skip any already on screen.
        const seen = new Set(previous.posts.map(post => post.id));
        return { ...previous, posts: [...previous.posts, ...data.posts.filter(post => !seen.has(post.id))], hasMore: data.hasMore };
      });
    } catch {
      if (current === generation.current) setMoreError(true);
    } finally {
      if (current === generation.current) setLoadingMore(false);
    }
  }

  function patchPost(id: string, patch: Partial<PublicPost> | ((post: PublicPost) => Partial<PublicPost>)) {
    setFeed(previous => ({
      ...previous,
      posts: previous.posts.map(post => (post.id === id ? { ...post, ...(typeof patch === "function" ? patch(post) : patch) } : post)),
    }));
  }

  function removePost(id: string) {
    setFeed(previous => ({ ...previous, posts: previous.posts.filter(post => post.id !== id) }));
  }

  const filtered = Boolean(search);
  const { status, posts, hasMore, loadedAt, savedAt } = feed;
  const announcement =
    status === "loading" ? t.loadingPosts :
    status === "error" ? t.feedError :
    status === "unsaved" ? t.notSavedYet :
    posted ? t.posted :
    posts.length === 0 ? (filtered ? t.noMatches : t.emptyFeed) :
    `${t.posts}: ${posts.length}`;

  return (
    <div className="community-feed">
      {signedIn ? (
        <Composer t={t} name={name} online={online} onPosted={handlePosted} />
      ) : (
        <div className="feed-signin">
          <Link className="secondary" href="/auth/sign-in"><LogIn size={18} />{t.signInToPost}</Link>
        </div>
      )}

      <div className="feed-toolbar">
        <div className="feed-search">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            value={query}
            maxLength={100}
            placeholder={t.searchPosts}
            aria-label={t.searchPosts}
            disabled={!online}
            title={online ? undefined : t.offlineAction}
            onChange={e => changeQuery(e.target.value)}
          />
        </div>
        <label className="feed-sort">
          <span>{t.sortLabel}</span>
          <select value={sort} disabled={!online} title={online ? undefined : t.offlineAction} onChange={e => changeSort(e.target.value as Sort)}>
            <option value="newest">{t.sortNewest}</option>
            <option value="liked">{t.sortLiked}</option>
          </select>
        </label>
        <button type="button" className="secondary feed-refresh" onClick={reload}>
          <RefreshCw size={18} aria-hidden="true" /><span>{t.refresh}</span>
        </button>
      </div>

      <p className="sr-only" aria-live="polite">{announcement}</p>

      {savedAt && status !== "unsaved" && (
        <p className="feed-saved"><WifiOff size={16} aria-hidden="true" />{t.savedPosts(savedTime(savedAt, locale))}</p>
      )}

      {status === "unsaved" ? (
        <div className="feed-state">
          <p role="alert">{t.notSavedYet}</p>
          <button type="button" className="secondary" onClick={reload}>{t.retry}</button>
        </div>
      ) : status === "error" ? (
        <div className="feed-state">
          <p role="alert">{t.feedError}</p>
          <button type="button" className="secondary" onClick={reload}>{t.retry}</button>
        </div>
      ) : status === "loading" && posts.length === 0 ? (
        <p className="feed-state">{t.loadingPosts}</p>
      ) : posts.length === 0 ? (
        <p className="feed-state">{filtered ? t.noMatches : t.emptyFeed}</p>
      ) : (
        <>
          <ul className="feed-list" aria-busy={status === "loading"}>
            {posts.map(post => (
              <li key={post.id}>
                <PostItem
                  key={`${post.id}-${loadedAt}`}
                  post={post}
                  onOpenProfile={onOpenProfile}
                  t={t}
                  locale={locale}
                  now={loadedAt}
                  signedIn={signedIn}
                  online={online}
                  onPatch={patchPost}
                  onRemove={removePost}
                />
              </li>
            ))}
          </ul>
          {moreError && <p role="alert" className="feed-error">{t.feedError}</p>}
          {hasMore && (
            <button type="button" className="secondary feed-more" disabled={!online || loadingMore || status === "loading"} title={online ? undefined : t.offlineAction} onClick={loadMore}>
              {loadingMore ? t.loadingPosts : t.loadMore}
            </button>
          )}
        </>
      )}
    </div>
  );
}

function Counter({ id, length, limit, t }: { id: string; length: number; limit: number; t: Copy }) {
  const left = limit - length;
  return left <= SHOW_COUNTER_AT ? <small id={id} className="feed-count">{t.charactersLeft(left)}</small> : null;
}

function Composer({ t, name, online, onPosted }: { t: Copy; name: string; online: boolean; onPosted: () => void }) {
  const [body, setBody] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<ActionFailure>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    setError(null);
    try {
      await send("/api/posts", { method: "POST", body: JSON.stringify({ body: text, isAnonymous: anonymous }) });
      setBody("");
      onPosted();
    } catch (caught) {
      setError(failureOf(caught));
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="feed-composer" onSubmit={submit} aria-busy={sending}>
      <textarea
        value={body}
        maxLength={POST_LIMIT}
        placeholder={t.composePlaceholder}
        aria-label={t.composePlaceholder}
        aria-describedby={POST_LIMIT - body.length <= SHOW_COUNTER_AT ? "feed-compose-count" : undefined}
        onChange={e => setBody(e.target.value)}
      />
      <div className="feed-options">
        <label className="feed-switch">
          <input type="checkbox" role="switch" checked={anonymous} onChange={e => setAnonymous(e.target.checked)} />
          {t.postAnonymously}
        </label>
      </div>
      <div className="feed-submit">
        <span className="feed-as">
          {anonymous ? <VenetianMask size={18} aria-hidden="true" /> : <UserRound size={18} aria-hidden="true" />}
          {t.postAs(anonymous ? t.author : name)}
        </span>
        <Counter id="feed-compose-count" length={body.length} limit={POST_LIMIT} t={t} />
        <button className="primary" disabled={!online || sending || !body.trim()}>{sending ? t.posting : t.postButton}</button>
      </div>
      {!online && <p className="feed-offline-hint">{t.offlineAction}</p>}
      <ActionError failure={error} t={t} />
    </form>
  );
}

type PostItemProps = {
  post: PublicPost;
  t: Copy;
  locale: string;
  now: number;
  signedIn: boolean;
  online: boolean;
  onPatch: (id: string, patch: Partial<PublicPost> | ((post: PublicPost) => Partial<PublicPost>)) => void;
  onRemove: (id: string) => void;
  onOpenProfile: OpenProfile;
};

/** Avatar and name for a post or comment; named authors open their profile, anonymous ones never do. */
function AuthorBadge({ author, isMine, iconSize, t, onOpenProfile, children }: {
  author: { name: string } | null;
  children: ReactNode;
  isMine: boolean;
  iconSize: number;
  t: Copy;
  onOpenProfile: OpenProfile;
}) {
  if (!author) {
    return (
      <>
        <span className="feed-avatar" aria-hidden="true"><VenetianMask size={iconSize} /></span>
        <div><b>{t.author}</b>{children}</div>
      </>
    );
  }
  const name = author.name || t.author;
  const open = () => onOpenProfile({ name, isMine });
  return (
    <>
      {/* The name button is the keyboard and screen-reader target; the avatar is a larger mouse/touch target for the same action. */}
      <button type="button" className="feed-avatar" tabIndex={-1} aria-hidden="true" onClick={open}>
        <UserRound size={iconSize} />
      </button>
      <div>
        <button type="button" className="feed-author" aria-label={t.viewProfile(name)} onClick={open}>{name}</button>
        {children}
      </div>
    </>
  );
}

function PostItem({ post, t, locale, now, signedIn, online, onPatch, onRemove, onOpenProfile }: PostItemProps) {
  const offlineTitle = online ? undefined : t.offlineAction;
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState<PublicComment[] | null>(null);
  const [commentsStatus, setCommentsStatus] = useState<"idle" | "loading" | "error" | "unsaved">("idle");
  const [commentsLoadedAt, setCommentsLoadedAt] = useState(now);
  const [likePending, setLikePending] = useState(false);
  const [error, setError] = useState<ActionFailure>(null);
  const commentsId = `comments-${post.id}`;

  async function loadComments() {
    setCommentsStatus("loading");
    try {
      const data = await send<{ comments: PublicComment[] }>(`/api/posts/${post.id}/comments`);
      setComments(data.comments);
      setCommentsLoadedAt(Date.now());
      setCommentsStatus("idle");
    } catch (caught) {
      setCommentsStatus(failureOf(caught) === "offline" ? "unsaved" : "error");
    }
  }

  function toggleComments() {
    const next = !open;
    setOpen(next);
    if (next && comments === null && commentsStatus !== "loading") void loadComments();
  }

  async function toggleLike() {
    if (likePending) return;
    const previous = { likedByMe: post.likedByMe, likeCount: post.likeCount };
    const liked = !previous.likedByMe;
    setLikePending(true);
    setError(null);
    onPatch(post.id, { likedByMe: liked, likeCount: Math.max(0, previous.likeCount + (liked ? 1 : -1)) });
    try {
      const result = await send<{ likeCount: number; likedByMe: boolean }>(`/api/posts/${post.id}/like`, { method: liked ? "PUT" : "DELETE" });
      onPatch(post.id, result);
    } catch (caught) {
      onPatch(post.id, previous);
      setError(failureOf(caught));
    } finally {
      setLikePending(false);
    }
  }

  async function deletePost() {
    if (!window.confirm(t.confirmDelete)) return;
    setError(null);
    try {
      await send(`/api/posts/${post.id}`, { method: "DELETE" });
      onRemove(post.id);
    } catch (caught) {
      setError(failureOf(caught));
    }
  }

  async function deleteComment(id: string) {
    if (!window.confirm(t.confirmDelete)) return;
    setError(null);
    try {
      await send(`/api/posts/${post.id}/comments/${id}`, { method: "DELETE" });
      setComments(list => list?.filter(comment => comment.id !== id) ?? null);
      onPatch(post.id, current => ({ commentCount: Math.max(0, current.commentCount - 1) }));
    } catch (caught) {
      setError(failureOf(caught));
    }
  }

  function addComment(comment: PublicComment) {
    setComments(list => [...(list ?? []), comment]);
    onPatch(post.id, current => ({ commentCount: current.commentCount + 1 }));
  }

  return (
    <article className="feed-post">
      <div className="feed-meta">
        <AuthorBadge author={post.author} isMine={post.isMine} iconSize={18} t={t} onOpenProfile={onOpenProfile}>
          <small>
            <time dateTime={post.createdAt} title={new Date(post.createdAt).toLocaleString(locale)}>{relativeTime(post.createdAt, now, locale)}</time>
          </small>
        </AuthorBadge>
        {post.isMine && (
          <button type="button" className="feed-icon" aria-label={t.deletePost} title={offlineTitle ?? t.deletePost} disabled={!online} onClick={deletePost}>
            <Trash size={18} />
          </button>
        )}
      </div>

      <p className="feed-body">{post.body}</p>

      <div className="feed-actions">
        {signedIn ? (
          <button
            type="button"
            className="feed-like"
            aria-pressed={post.likedByMe}
            aria-label={`${t.like}, ${t.likes(post.likeCount)}`}
            title={offlineTitle ?? (post.likedByMe ? t.unlike : t.like)}
            disabled={!online}
            onClick={toggleLike}
          >
            <Heart size={18} fill={post.likedByMe ? "currentColor" : "none"} aria-hidden="true" />
            <span aria-hidden="true">{post.likeCount}</span>
          </button>
        ) : (
          <span className="feed-tally"><Heart size={18} aria-hidden="true" />{t.likes(post.likeCount)}</span>
        )}
        <button type="button" aria-expanded={open} aria-controls={commentsId} onClick={toggleComments}>
          <MessageCircle size={18} aria-hidden="true" />
          {t.comments(post.commentCount)}
          <span className="sr-only">, {open ? t.hideComments : t.showComments}</span>
        </button>
        {!signedIn && <Link className="feed-signin-link" href="/auth/sign-in">{t.signInToInteract}</Link>}
      </div>
      <ActionError failure={error} t={t} className="feed-error" />

      <div id={commentsId} className="feed-comments" hidden={!open}>
        {commentsStatus === "loading" && <p>{t.loadingPosts}</p>}
        {(commentsStatus === "error" || commentsStatus === "unsaved") && (
          <div className="feed-state">
            <p role="alert">{commentsStatus === "unsaved" ? t.offlineAction : t.actionError}</p>
            <button type="button" className="secondary" onClick={loadComments}>{t.retry}</button>
          </div>
        )}
        {comments && comments.length === 0 && <small>{t.noComments}</small>}
        {comments && comments.length > 0 && (
          <ul>
            {comments.map(comment => (
              <li key={comment.id}>
                <div className="feed-meta">
                  <AuthorBadge author={comment.author} isMine={comment.isMine} iconSize={15} t={t} onOpenProfile={onOpenProfile}>
                    <small>
                      <time dateTime={comment.createdAt} title={new Date(comment.createdAt).toLocaleString(locale)}>
                        {relativeTime(comment.createdAt, commentsLoadedAt, locale)}
                      </time>
                    </small>
                  </AuthorBadge>
                  {comment.isMine && (
                    <button type="button" className="feed-icon" aria-label={t.deleteComment} title={offlineTitle ?? t.deleteComment} disabled={!online} onClick={() => deleteComment(comment.id)}>
                      <Trash size={16} />
                    </button>
                  )}
                </div>
                <p className="feed-body">{comment.body}</p>
              </li>
            ))}
          </ul>
        )}
        {signedIn && open && comments !== null && <CommentForm postId={post.id} t={t} online={online} onAdded={addComment} />}
      </div>
    </article>
  );
}

function CommentForm({ postId, t, online, onAdded }: { postId: string; t: Copy; online: boolean; onAdded: (comment: PublicComment) => void }) {
  const [body, setBody] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<ActionFailure>(null);
  const countId = `comment-count-${postId}`;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    setError(null);
    try {
      const { comment } = await send<{ comment: PublicComment }>(`/api/posts/${postId}/comments`, {
        method: "POST",
        body: JSON.stringify({ body: text, isAnonymous: anonymous }),
      });
      setBody("");
      onAdded(comment);
    } catch (caught) {
      setError(failureOf(caught));
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="feed-reply" onSubmit={submit} aria-busy={sending}>
      <textarea
        value={body}
        rows={2}
        maxLength={COMMENT_LIMIT}
        placeholder={t.commentPlaceholder}
        aria-label={t.commentPlaceholder}
        aria-describedby={COMMENT_LIMIT - body.length <= SHOW_COUNTER_AT ? countId : undefined}
        onChange={e => setBody(e.target.value)}
      />
      <div className="feed-submit">
        <label className="feed-switch">
          <input type="checkbox" role="switch" checked={anonymous} onChange={e => setAnonymous(e.target.checked)} />
          {t.commentAnonymously}
        </label>
        <Counter id={countId} length={body.length} limit={COMMENT_LIMIT} t={t} />
        <button className="primary" disabled={!online || sending || !body.trim()}>{sending ? t.posting : t.replyButton}</button>
      </div>
      {!online && <p className="feed-offline-hint">{t.offlineAction}</p>}
      <ActionError failure={error} t={t} />
    </form>
  );
}
