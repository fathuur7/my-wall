import { FEED_LIMIT, WALL_MOOD_LABELS } from "@/constants/wall";
import type { WallFeedFilter, WallPost } from "@/types/wall";

function compareStringsDesc(left: string, right: string): number {
  if (right > left) {
    return 1;
  }
  if (right < left) {
    return -1;
  }
  return 0;
}

function comparePostsNewestFirst(left: WallPost, right: WallPost): number {
  const leftMs = Date.parse(left.created_at);
  const rightMs = Date.parse(right.created_at);
  const safeLeftMs = Number.isFinite(leftMs) ? leftMs : 0;
  const safeRightMs = Number.isFinite(rightMs) ? rightMs : 0;

  if (safeRightMs !== safeLeftMs) {
    return safeRightMs - safeLeftMs;
  }

  const isoOrder = compareStringsDesc(left.created_at, right.created_at);
  if (isoOrder !== 0) {
    return isoOrder;
  }

  return compareStringsDesc(left.id, right.id);
}

export function mergeWallPosts(
  existing: WallPost[],
  incoming: WallPost[],
  limit: number = FEED_LIMIT
): { posts: WallPost[]; addedIds: string[] } {
  const safeLimit =
    Number.isFinite(limit) && limit >= 0 ? Math.floor(limit) : FEED_LIMIT;

  const existingIds = new Set<string>();
  const byId = new Map<string, WallPost>();

  for (const post of existing) {
    existingIds.add(post.id);
    byId.set(post.id, post);
  }

  for (const post of incoming) {
    byId.set(post.id, post);
  }

  const posts = Array.from(byId.values())
    .sort(comparePostsNewestFirst)
    .slice(0, safeLimit);

  const addedIds = posts
    .filter((post) => !existingIds.has(post.id))
    .map((post) => post.id);

  return { posts, addedIds };
}

export function upsertWallPost(
  existing: WallPost[],
  updated: WallPost
): WallPost[] {
  const index = existing.findIndex((post) => post.id === updated.id);
  if (index !== -1) {
    const next = existing.slice();
    next[index] = updated;
    return next;
  }

  return mergeWallPosts(existing, [updated], FEED_LIMIT).posts;
}

export function removeWallPost(
  existing: WallPost[],
  postId: string
): WallPost[] {
  const trimmedId = postId.trim();
  if (trimmedId.length === 0) {
    return existing;
  }
  if (!existing.some((post) => post.id === trimmedId)) {
    return existing;
  }
  return existing.filter((post) => post.id !== trimmedId);
}

export function filterWallPosts(
  posts: WallPost[],
  filter: WallFeedFilter
): WallPost[] {
  if (filter === "photos") {
    return posts.filter(
      (post) => post.image_url !== null && post.image_url.trim().length > 0
    );
  }

  if (filter === "notes") {
    return posts.filter(
      (post) => post.image_url === null || post.image_url.trim().length === 0
    );
  }

  return posts;
}

export function searchAndFilterPosts(
  posts: WallPost[],
  options: { filter: WallFeedFilter; query?: string; author?: string }
): WallPost[] {
  let result = filterWallPosts(posts, options.filter);

  const normalizedAuthor = options.author?.trim().toLowerCase() ?? "";
  if (normalizedAuthor.length > 0) {
    result = result.filter(
      (post) => post.author_name.trim().toLowerCase() === normalizedAuthor
    );
  }

  const normalizedQuery = options.query?.trim().toLowerCase() ?? "";
  if (normalizedQuery.length > 0) {
    result = result.filter((post) => {
      if (
        post.author_name.toLowerCase().includes(normalizedQuery) ||
        post.body.toLowerCase().includes(normalizedQuery)
      ) {
        return true;
      }

      if (post.mood !== null) {
        const moodLabel = WALL_MOOD_LABELS[post.mood].toLowerCase();
        return (
          post.mood.includes(normalizedQuery) ||
          moodLabel.includes(normalizedQuery)
        );
      }

      return false;
    });
  }

  return result;
}
