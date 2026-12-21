"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FEED_LIMIT } from "@/constants/wall";
import { useAnonymousSession } from "@/hooks/useAnonymousSession";
import { usePostDeleteAction } from "@/hooks/usePostDeleteAction";
import { usePostLikeAction } from "@/hooks/usePostLikeAction";
import { useRecentPostIds } from "@/hooks/useRecentPostIds";
import { fetchLatestPosts } from "@/lib/supabase/postsApi";
import { subscribeToNewPosts } from "@/lib/supabase/realtimeSub";
import { mergeWallPosts, removeWallPost, upsertWallPost } from "@/lib/wall/mergePosts";
import { extractRecentVisitors } from "@/lib/wall/visitors";
import type { WallFeedStatus, WallPost, WallVisitor } from "@/types/wall";

const TIME_REFRESH_INTERVAL_MS = 30_000;

export interface UseWallFeedResult {
  posts: WallPost[];
  status: WallFeedStatus;
  error: string | null;
  isLive: boolean;
  recentIds: ReadonlySet<string>;
  nowMs: number;
  userId: string | null;
  isSessionReady: boolean;
  retry: () => void;
  prependPost: (post: WallPost) => void;
  toggleLike: (postId: string) => Promise<void>;
  deletePost: (postId: string) => Promise<boolean>;
  likedIds: ReadonlySet<string>;
  likingIds: ReadonlySet<string>;
  deletingIds: ReadonlySet<string>;
  visitors: WallVisitor[];
  photoCount: number;
}

export function useWallFeed(): UseWallFeedResult {
  const [posts, setPosts] = useState<WallPost[]>([]);
  const [status, setStatus] = useState<WallFeedStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [reloadToken, setReloadToken] = useState(0);

  const { userId, isSessionReady } = useAnonymousSession();
  const { likedIds, likingIds, toggleLike, removeLikedId } = usePostLikeAction(setPosts, userId);
  const { recentIds, markRecentId } = useRecentPostIds();
  const knownIdsRef = useRef<Set<string>>(new Set());

  const integrateIncomingPost = useCallback(
    (incoming: WallPost) => {
      const isNew = !knownIdsRef.current.has(incoming.id);
      knownIdsRef.current.add(incoming.id);
      setPosts((prev) => mergeWallPosts(prev, [incoming], FEED_LIMIT).posts);
      setNowMs(Date.now());
      if (isNew) markRecentId(incoming.id);
    },
    [markRecentId]
  );

  const handleUpdatedPost = useCallback((updated: WallPost) => {
    setPosts((prev) => upsertWallPost(prev, updated));
  }, []);

  const handleDeletedPost = useCallback(
    (postId: string) => {
      knownIdsRef.current.delete(postId);
      setPosts((prev) => removeWallPost(prev, postId));
      removeLikedId(postId);
    },
    [removeLikedId]
  );

  const { deletingIds, deletePost } = usePostDeleteAction(handleDeletedPost);

  const prependPost = useCallback(
    (post: WallPost) => {
      integrateIncomingPost(post);
      setStatus("ready");
      setError(null);
    },
    [integrateIncomingPost]
  );

  const retry = useCallback(() => {
    setStatus("loading");
    setError(null);
    setReloadToken((count) => count + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchLatestPosts(FEED_LIMIT)
      .then((fetched) => {
        if (cancelled) return;
        for (const post of fetched) knownIdsRef.current.add(post.id);
        setPosts((prev) => mergeWallPosts(prev, fetched, FEED_LIMIT).posts);
        setNowMs(Date.now());
        setStatus("ready");
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof Error && err.message.trim().length > 0
            ? err.message
            : "Could not load wall posts.";
        setError(message);
        setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  useEffect(() => {
    return subscribeToNewPosts(
      integrateIncomingPost,
      setIsLive,
      handleUpdatedPost,
      handleDeletedPost
    );
  }, [handleDeletedPost, handleUpdatedPost, integrateIncomingPost]);

  useEffect(() => {
    const id = window.setInterval(
      () => setNowMs(Date.now()),
      TIME_REFRESH_INTERVAL_MS
    );
    return () => window.clearInterval(id);
  }, []);

  const visitors = useMemo(() => extractRecentVisitors(posts, 6), [posts]);
  const photoCount = useMemo(
    () =>
      posts.filter(
        (post) => post.image_url !== null && post.image_url.trim().length > 0
      ).length,
    [posts]
  );

  return {
    posts, status, error, isLive, recentIds, nowMs, userId, isSessionReady,
    retry, prependPost, toggleLike, deletePost,
    likedIds, likingIds, deletingIds, visitors, photoCount,
  };
}
