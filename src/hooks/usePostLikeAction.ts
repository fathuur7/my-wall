"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLikedPosts } from "@/hooks/useLikedPosts";
import { likeWallPost } from "@/lib/supabase/postsApi";
import { upsertWallPost } from "@/lib/wall/mergePosts";
import type { WallPost } from "@/types/wall";

type SetPosts = React.Dispatch<React.SetStateAction<WallPost[]>>;

function toggleSetValue(
  prev: ReadonlySet<string>,
  value: string,
  include: boolean
): ReadonlySet<string> {
  if (prev.has(value) === include) return prev;
  const next = new Set(prev);
  if (include) next.add(value);
  else next.delete(value);
  return next;
}

function adjustPostLikes(
  posts: WallPost[],
  postId: string,
  delta: number
): WallPost[] {
  return posts.map((post) =>
    post.id === postId
      ? { ...post, likes_count: Math.max(0, post.likes_count + delta) }
      : post
  );
}

export function usePostLikeAction(setPosts: SetPosts): {
  likedIds: ReadonlySet<string>;
  likingIds: ReadonlySet<string>;
  toggleLike: (postId: string) => Promise<void>;
} {
  const { likedIds, isLiked, markLiked } = useLikedPosts();
  const [likingIds, setLikingIds] = useState<ReadonlySet<string>>(
    () => new Set<string>()
  );

  const likingIdsRef = useRef<Set<string>>(new Set());
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const toggleLike = useCallback(
    async (postId: string): Promise<void> => {
      if (likingIdsRef.current.has(postId)) return;

      const wasLiked = isLiked(postId);
      const delta: 1 | -1 = wasLiked ? -1 : 1;

      likingIdsRef.current.add(postId);
      setLikingIds((prev) => toggleSetValue(prev, postId, true));
      markLiked(postId, !wasLiked);
      setPosts((prev) => adjustPostLikes(prev, postId, delta));

      try {
        const updated = await likeWallPost(postId, delta);
        if (isMountedRef.current) {
          setPosts((prev) => upsertWallPost(prev, updated));
        }
      } catch {
        markLiked(postId, wasLiked);
        if (isMountedRef.current) {
          setPosts((prev) => adjustPostLikes(prev, postId, -delta));
        }
      } finally {
        likingIdsRef.current.delete(postId);
        if (isMountedRef.current) {
          setLikingIds((prev) => toggleSetValue(prev, postId, false));
        }
      }
    },
    [isLiked, markLiked, setPosts]
  );

  return { likedIds, likingIds, toggleLike };
}
