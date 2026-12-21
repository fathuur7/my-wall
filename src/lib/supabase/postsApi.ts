import type { SupabaseClient } from "@supabase/supabase-js";
import { FEED_LIMIT } from "@/constants/wall";
import { getSupabaseClient, getSupabaseUrl } from "@/lib/supabase/client";
import { isWallMood, parseWallPost } from "@/lib/wall/parsePost";
import {
  isValidWallPhotoUrl,
  validateAuthorName,
  validateMessageBody,
} from "@/lib/wall/validation";
import type { CreateWallPostInput, WallPost } from "@/types/wall";

const POST_COLUMNS =
  "id, author_name, body, image_url, mood, likes_count, created_at";

function requireSupabase(): { supabase: SupabaseClient; supabaseUrl: string } {
  const supabase = getSupabaseClient();
  const supabaseUrl = getSupabaseUrl();
  if (supabase === null || supabaseUrl === null) {
    throw new Error("Wall connection is not configured yet.");
  }
  return { supabase, supabaseUrl };
}

function parseSinglePost(data: unknown, supabaseUrl: string): WallPost {
  const rawRow: unknown = Array.isArray(data) ? data[0] : data;
  const parsed = parseWallPost(rawRow, supabaseUrl);
  if (parsed === null) {
    throw new Error("Server returned an unexpected post response.");
  }
  return parsed;
}

function parseNonNegativeInt(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0) {
    return Math.floor(raw);
  }
  if (typeof raw === "object" && raw !== null && "poke_count" in raw) {
    return parseNonNegativeInt((raw as { poke_count: unknown }).poke_count);
  }
  return null;
}

export async function fetchLatestPosts(
  limit: number = FEED_LIMIT
): Promise<WallPost[]> {
  const { supabase, supabaseUrl } = requireSupabase();
  const safeLimit =
    Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : FEED_LIMIT;

  const { data, error } = await supabase
    .from("posts")
    .select(POST_COLUMNS)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(safeLimit);

  if (error) throw new Error(error.message || "Could not load wall posts.");
  if (!Array.isArray(data)) {
    throw new Error("Received an unexpected feed response.");
  }

  const posts: WallPost[] = [];
  for (const row of data) {
    const parsed = parseWallPost(row, supabaseUrl);
    if (parsed !== null) posts.push(parsed);
  }
  return posts;
}

export async function createWallPost(
  input: CreateWallPostInput
): Promise<WallPost> {
  const authorResult = validateAuthorName(input.author_name);
  if (!authorResult.ok) throw new Error(authorResult.error);

  const bodyResult = validateMessageBody(input.body);
  if (!bodyResult.ok) throw new Error(bodyResult.error);

  const normalizedMood = input.mood ?? null;
  if (normalizedMood !== null && !isWallMood(normalizedMood)) {
    throw new Error("Choose a valid mood tag.");
  }

  const { supabase, supabaseUrl } = requireSupabase();
  const normalizedImageUrl =
    input.image_url && input.image_url.trim().length > 0
      ? input.image_url.trim()
      : null;

  if (!isValidWallPhotoUrl(normalizedImageUrl, supabaseUrl)) {
    throw new Error("Photo link must point to the wall photos bucket.");
  }

  const { data, error } = await supabase.rpc("create_wall_post", {
    p_author_name: authorResult.value,
    p_body: bodyResult.value,
    p_image_url: normalizedImageUrl,
    p_mood: normalizedMood,
  });

  if (error) throw new Error(error.message || "Could not publish your post.");
  return parseSinglePost(data, supabaseUrl);
}

export async function likeWallPost(
  postId: string,
  delta: 1 | -1
): Promise<WallPost> {
  const trimmedId = postId.trim();
  if (trimmedId.length === 0) throw new Error("Missing post identifier.");
  if (delta !== 1 && delta !== -1) throw new Error("Invalid like update.");

  const { supabase, supabaseUrl } = requireSupabase();
  const { data, error } = await supabase.rpc("like_wall_post", {
    p_post_id: trimmedId,
    p_delta: delta,
  });

  if (error) throw new Error(error.message || "Could not update like.");
  return parseSinglePost(data, supabaseUrl);
}

export async function fetchPokeCount(): Promise<number> {
  const { supabase } = requireSupabase();
  const { data, error } = await supabase
    .from("wall_meta")
    .select("poke_count")
    .eq("meta_key", "primary")
    .maybeSingle();

  if (error) throw new Error(error.message || "Could not load poke count.");
  return parseNonNegativeInt(data) ?? 0;
}

export async function pokeWall(): Promise<number> {
  const { supabase } = requireSupabase();
  const { data, error } = await supabase.rpc("poke_wall");

  if (error) throw new Error(error.message || "Could not send poke.");
  const raw: unknown = Array.isArray(data) ? data[0] : data;
  const count = parseNonNegativeInt(raw);
  if (count === null) {
    throw new Error("Server returned an unexpected poke count.");
  }
  return count;
}
