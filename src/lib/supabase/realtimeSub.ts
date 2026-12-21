import { getSupabaseUrl } from "@/lib/supabase/client";
import { createManagedChannel } from "@/lib/supabase/realtimeChannel";
import { parseWallPost } from "@/lib/wall/parsePost";
import type { WallPost } from "@/types/wall";

type PostCallback = (post: WallPost) => void;
type StatusCallback = (live: boolean) => void;
type PokeCountCallback = (count: number) => void;

interface PostSubscriber {
  onInsert: PostCallback;
  onStatus?: StatusCallback;
  onUpdate?: PostCallback;
}

interface PokeSubscriber {
  onCount: PokeCountCallback;
}

const postsChannel = createManagedChannel<PostSubscriber>(
  "wall-posts-live",
  (channel, getSubscribers) => {
    const supabaseUrl = getSupabaseUrl() ?? undefined;

    return channel
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "posts" },
        (payload) => {
          const parsed = parseWallPost(payload.new, supabaseUrl);
          if (parsed === null) return;
          for (const subscriber of getSubscribers()) {
            subscriber.onInsert(parsed);
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "posts" },
        (payload) => {
          const parsed = parseWallPost(payload.new, supabaseUrl);
          if (parsed === null) return;
          for (const subscriber of getSubscribers()) {
            subscriber.onUpdate?.(parsed);
          }
        }
      );
  },
  (live, subscribers) => {
    for (const subscriber of subscribers) {
      subscriber.onStatus?.(live);
    }
  }
);

function parsePokePayload(raw: unknown): number | null {
  if (typeof raw !== "object" || raw === null) {
    return null;
  }
  const record = raw as Record<string, unknown>;
  if (record.meta_key !== undefined && record.meta_key !== "primary") {
    return null;
  }
  const value = record.poke_count;
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return Math.floor(value);
  }
  return null;
}

const pokesChannel = createManagedChannel<PokeSubscriber>(
  "wall-meta-live",
  (channel, getSubscribers) =>
    channel.on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "wall_meta" },
      (payload) => {
        const count = parsePokePayload(payload.new);
        if (count === null) return;
        for (const subscriber of getSubscribers()) {
          subscriber.onCount(count);
        }
      }
    )
);

export function subscribeToNewPosts(
  onInsert: PostCallback,
  onStatus?: StatusCallback,
  onUpdate?: PostCallback
): () => void {
  return postsChannel.subscribe(
    { onInsert, onStatus, onUpdate },
    (subscriber) => subscriber.onStatus?.(true)
  );
}

export function subscribeToWallPokes(onCount: PokeCountCallback): () => void {
  return pokesChannel.subscribe({ onCount });
}
