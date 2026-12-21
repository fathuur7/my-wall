import type { WallPost, WallVisitor } from "@/types/wall";

const TONE_COUNT = 6;
const DEFAULT_VISITOR_LIMIT = 6;

export function getAuthorInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);
  if (parts.length === 0) return "?";
  if (parts.length >= 2) {
    const first = Array.from(parts[0])[0] ?? "";
    const second = Array.from(parts[1])[0] ?? "";
    return `${first}${second}`.toUpperCase();
  }
  return Array.from(parts[0]).slice(0, 2).join("").toUpperCase();
}

export function getAuthorToneIndex(name: string): number {
  const normalized = name.trim().toLowerCase();
  let hash = 2166136261;
  for (let index = 0; index < normalized.length; index += 1) {
    hash ^= normalized.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % TONE_COUNT;
}

function toSafeMs(iso: string): number {
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

export function extractRecentVisitors(
  posts: WallPost[],
  limit: number = DEFAULT_VISITOR_LIMIT
): WallVisitor[] {
  const safeLimit =
    Number.isFinite(limit) && limit >= 0
      ? Math.floor(limit)
      : DEFAULT_VISITOR_LIMIT;
  if (safeLimit === 0) return [];

  const byAuthor = new Map<string, WallVisitor>();

  for (const post of posts) {
    const displayName = post.author_name.trim();
    if (displayName.length === 0) continue;

    const key = displayName.toLowerCase();
    const existing = byAuthor.get(key);
    if (existing === undefined) {
      byAuthor.set(key, {
        name: displayName,
        initials: getAuthorInitials(displayName),
        toneIndex: getAuthorToneIndex(displayName),
        postCount: 1,
        lastSeenAt: post.created_at,
      });
      continue;
    }

    const isNewer = toSafeMs(post.created_at) > toSafeMs(existing.lastSeenAt);
    byAuthor.set(key, {
      ...existing,
      name: isNewer ? displayName : existing.name,
      postCount: existing.postCount + 1,
      lastSeenAt: isNewer ? post.created_at : existing.lastSeenAt,
    });
  }

  return Array.from(byAuthor.values())
    .sort((left, right) => {
      const diff = toSafeMs(right.lastSeenAt) - toSafeMs(left.lastSeenAt);
      return diff !== 0 ? diff : left.name.localeCompare(right.name);
    })
    .slice(0, safeLimit);
}
