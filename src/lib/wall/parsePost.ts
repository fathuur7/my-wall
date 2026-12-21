import { WALL_MOOD_LABELS } from "@/constants/wall";
import { isValidWallPhotoUrl } from "@/lib/wall/validation";
import type { ToggleLikeResult, WallMood, WallPost } from "@/types/wall";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isWallMood(value: unknown): value is WallMood {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(WALL_MOOD_LABELS, value)
  );
}

function parseLikesCount(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0) {
    return Math.floor(raw);
  }
  return 0;
}

function parseMood(raw: unknown): WallMood | null {
  if (raw === null || raw === undefined) {
    return null;
  }
  if (typeof raw !== "string") {
    return null;
  }
  const normalized = raw.trim().toLowerCase();
  return isWallMood(normalized) ? normalized : null;
}

function parseOwnerId(raw: unknown): string | null {
  if (typeof raw !== "string") {
    return null;
  }
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function parseWallPost(
  raw: unknown,
  supabaseUrl?: string
): WallPost | null {
  if (!isRecord(raw)) {
    return null;
  }

  const {
    id,
    author_name,
    body,
    image_url,
    mood,
    likes_count,
    owner_id,
    created_at,
  } = raw;

  if (typeof id !== "string" || id.trim().length === 0) {
    return null;
  }
  if (typeof author_name !== "string" || author_name.trim().length === 0) {
    return null;
  }
  if (typeof body !== "string" || body.trim().length === 0) {
    return null;
  }
  if (typeof created_at !== "string" || !Number.isFinite(Date.parse(created_at))) {
    return null;
  }

  let normalizedImageUrl: string | null = null;
  if (image_url !== null && image_url !== undefined) {
    if (typeof image_url !== "string") {
      return null;
    }
    const trimmedUrl = image_url.trim();
    if (trimmedUrl.length > 0) {
      if (supabaseUrl) {
        if (!isValidWallPhotoUrl(trimmedUrl, supabaseUrl)) {
          return null;
        }
      } else if (
        !trimmedUrl.startsWith("https://") &&
        !trimmedUrl.startsWith("http://")
      ) {
        return null;
      }
      normalizedImageUrl = trimmedUrl;
    }
  }

  return {
    id,
    author_name,
    body,
    image_url: normalizedImageUrl,
    mood: parseMood(mood),
    likes_count: parseLikesCount(likes_count),
    owner_id: parseOwnerId(owner_id),
    created_at,
  };
}

export function parseToggleLikeResult(
  raw: unknown,
  supabaseUrl?: string
): ToggleLikeResult | null {
  if (!isRecord(raw) || typeof raw.liked !== "boolean") {
    return null;
  }
  const post = parseWallPost(raw.post, supabaseUrl);
  if (post === null) {
    return null;
  }
  return { post, liked: raw.liked };
}
