"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchOwnLikedPostIds,
  toggleWallPostLike,
} from "@/lib/supabase/postsApi";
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

export function usePostLikeAction(
  setPosts: SetPosts,
  userId: string | null
): {
  likedIds: ReadonlySet<string>;
  likingIds: ReadonlySet<string>;
  toggleLike: (postId: string) => Promise<void>;
  removeLikedId: (postId: string) => void;
} {
  const [likedIds, setLikedIds] = useState<ReadonlySet<string>>(
    () => new Set<string>()
  );
  const [likingIds, setLikingIds] = useState<ReadonlySet<string>>(
    () => new Set<string>()
  );

  const likedIdsRef = useRef<ReadonlySet<string>>(likedIds);
  const likingIdsRef = useRef<Set<string>>(new Set());
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    likedIdsRef.current = likedIds;
  }, [likedIds]);

  useEffect(() => {
    if (userId === null) return;
    let cancelled = false;

    fetchOwnLikedPostIds()
      .then((ids) => {
        if (cancelled) return;
        const pendingIds = Array.from(likingIdsRef.current);
        setLikedIds((prev) => {
          const next = new Set(ids);
          for (const pendingId of pendingIds) {
            if (prev.has(pendingId)) next.add(pendingId);
            else next.delete(pendingId);
          }
          return next;
        });
      })
      .catch(() => {
        // Keep current local state if initial likes hydration fails.
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const removeLikedId = useCallback((postId: string) => {
    setLikedIds((prev) => toggleSetValue(prev, postId, false));
  }, []);

  const toggleLike = useCallback(
    async (postId: string): Promise<void> => {
      const trimmedId = postId.trim();
      if (trimmedId.length === 0 || likingIdsRef.current.has(trimmedId)) {
        return;
      }

      const wasLiked = likedIdsRef.current.has(trimmedId);
      const optimisticDelta = wasLiked ? -1 : 1;

      likingIdsRef.current.add(trimmedId);
      setLikingIds((prev) => toggleSetValue(prev, trimmedId, true));
      setLikedIds((prev) => toggleSetValue(prev, trimmedId, !wasLiked));
      setPosts((prev) => adjustPostLikes(prev, trimmedId, optimisticDelta));

      try {
        const result = await toggleWallPostLike(trimmedId);
        if (isMountedRef.current) {
          setLikedIds((prev) => toggleSetValue(prev, trimmedId, result.liked));
          setPosts((prev) => upsertWallPost(prev, result.post));
        }
      } catch {
        if (isMountedRef.current) {
          setLikedIds((prev) => toggleSetValue(prev, trimmedId, wasLiked));
          setPosts((prev) => adjustPostLikes(prev, trimmedId, -optimisticDelta));
        }
      } finally {
        likingIdsRef.current.delete(trimmedId);
        if (isMountedRef.current) {
          setLikingIds((prev) => toggleSetValue(prev, trimmedId, false));
        }
      }
    },
    [setPosts]
  );

  return { likedIds, likingIds, toggleLike, removeLikedId };
}
