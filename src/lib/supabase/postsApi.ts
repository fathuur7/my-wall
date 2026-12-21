import { FEED_LIMIT } from "@/constants/wall";
import { ensureAnonymousSession, getActiveUserId } from "@/lib/supabase/authSession";
import { getSupabaseClient, requireSupabase } from "@/lib/supabase/client";
import { isWallMood, parseToggleLikeResult, parseWallPost } from "@/lib/wall/parsePost";
import { isValidWallPhotoUrl, validateAuthorName, validateMessageBody } from "@/lib/wall/validation";
import type { CreateWallPostInput, ToggleLikeResult, WallPost } from "@/types/wall";

export { fetchPokeCount, pokeWall } from "@/lib/supabase/pokesApi";

const POST_COLUMNS =
  "id, author_name, body, image_url, mood, likes_count, owner_id, created_at";

function parseSinglePost(data: unknown, supabaseUrl: string): WallPost {
  const rawRow: unknown = Array.isArray(data) ? data[0] : data;
  const parsed = parseWallPost(rawRow, supabaseUrl);
  if (parsed === null) {
    throw new Error("Server returned an unexpected post response.");
  }
  return parsed;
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

export async function fetchOwnLikedPostIds(): Promise<string[]> {
  const supabase = getSupabaseClient();
  if (supabase === null) return [];

  const userId = await getActiveUserId();
  if (userId === null) return [];

  const { data, error } = await supabase
    .from("post_likes")
    .select("post_id")
    .eq("user_id", userId);

  if (error) throw new Error(error.message || "Could not load liked posts.");
  if (!Array.isArray(data)) return [];

  const likedPostIds: string[] = [];
  for (const row of data) {
    if (typeof row === "object" && row !== null && "post_id" in row) {
      const postId = (row as { post_id: unknown }).post_id;
      if (typeof postId === "string" && postId.trim().length > 0) {
        likedPostIds.push(postId.trim());
      }
    }
  }
  return likedPostIds;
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

  await ensureAnonymousSession();

  const { data, error } = await supabase.rpc("create_wall_post", {
    p_author_name: authorResult.value,
    p_body: bodyResult.value,
    p_image_url: normalizedImageUrl,
    p_mood: normalizedMood,
  });

  if (error) throw new Error(error.message || "Could not publish your post.");
  return parseSinglePost(data, supabaseUrl);
}

export async function toggleWallPostLike(
  postId: string
): Promise<ToggleLikeResult> {
  const trimmedId = postId.trim();
  if (trimmedId.length === 0) throw new Error("Missing post identifier.");

  const { supabase, supabaseUrl } = requireSupabase();
  await ensureAnonymousSession();

  const { data, error } = await supabase.rpc("toggle_wall_post_like", {
    p_post_id: trimmedId,
  });

  if (error) throw new Error(error.message || "Could not update like.");
  const raw: unknown = Array.isArray(data) ? data[0] : data;
  const parsed = parseToggleLikeResult(raw, supabaseUrl);
  if (parsed === null) {
    throw new Error("Server returned an unexpected like response.");
  }
  return parsed;
}

export async function deleteWallPost(postId: string): Promise<string> {
  const trimmedId = postId.trim();
  if (trimmedId.length === 0) throw new Error("Missing post identifier.");

  const { supabase } = requireSupabase();
  await ensureAnonymousSession();

  const { data, error } = await supabase.rpc("delete_wall_post", {
    p_post_id: trimmedId,
  });

  if (error) throw new Error(error.message || "Could not delete post.");
  const raw: unknown = Array.isArray(data) ? data[0] : data;
  if (typeof raw !== "string" || raw.trim().length === 0) {
    throw new Error("Server returned an unexpected delete response.");
  }
  return raw.trim();
}
