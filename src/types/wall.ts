export type WallMood = "coffee" | "shipping" | "campus" | "music" | "idea";

export interface WallMoodOption {
  value: WallMood;
  label: string;
}

export interface WallPost {
  id: string;
  author_name: string;
  body: string;
  image_url: string | null;
  mood: WallMood | null;
  likes_count: number;
  owner_id: string | null;
  created_at: string;
}

export interface ToggleLikeResult {
  post: WallPost;
  liked: boolean;
}

export interface CreateWallPostInput {
  author_name: string;
  body: string;
  image_url?: string | null;
  mood?: WallMood | null;
}

export interface WallVisitor {
  name: string;
  initials: string;
  toneIndex: number;
  postCount: number;
  lastSeenAt: string;
}

export type WallFeedFilter = "all" | "photos" | "notes";

export type UploadValidationResult =
  | { ok: true; extension: string }
  | { ok: false; error: string };

export type WallFeedStatus = "loading" | "ready" | "error";

export interface WallProfileDetail {
  label: string;
  value: string;
  href?: string;
}

export interface WallNavItem {
  href: string;
  label: string;
}

export interface WallProfileInfo {
  fullName: string;
  subtitle: string;
  statusLine: string;
  photoPath: string;
  photoAlt: string;
  photoWidth: number;
  photoHeight: number;
  githubUrl: string;
  details: readonly WallProfileDetail[];
  bio: readonly string[];
  stack: readonly string[];
}
