import type {
  WallFeedFilter,
  WallMood,
  WallMoodOption,
  WallNavItem,
} from "@/types/wall";

export const MAX_MESSAGE_LENGTH = 280;
export const MAX_AUTHOR_LENGTH = 60;
export const FEED_LIMIT = 50;

export const WALL_PHOTOS_BUCKET = "wall-photos";
export const WALL_PHOTOS_PUBLIC_PATH = "/storage/v1/object/public/wall-photos/";
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export const ALLOWED_PHOTO_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export const ALLOWED_PHOTO_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
  "gif",
] as const;

export const MIME_TO_PHOTO_EXTENSION: Readonly<Record<string, string>> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export const DEFAULT_AUTHOR_NAME = "Nur Fathur Rachman";

export const WALL_MOOD_OPTIONS: readonly WallMoodOption[] = [
  { value: "coffee", label: "Coffee" },
  { value: "shipping", label: "Shipping" },
  { value: "campus", label: "Campus" },
  { value: "music", label: "Listening" },
  { value: "idea", label: "Idea" },
] as const;

export const WALL_MOOD_LABELS: Record<WallMood, string> = {
  coffee: "Coffee",
  shipping: "Shipping",
  campus: "Campus",
  music: "Listening",
  idea: "Idea",
};

export const WALL_NAV_ITEMS: readonly WallNavItem[] = [
  { href: "/", label: "Wall" },
  { href: "/photos", label: "Photos" },
  { href: "/info", label: "Info" },
] as const;

export const WALL_FEED_FILTER_OPTIONS: readonly {
  id: WallFeedFilter;
  label: string;
}[] = [
  { id: "all", label: "All posts" },
  { id: "photos", label: "With photos" },
  { id: "notes", label: "Notes only" },
] as const;
