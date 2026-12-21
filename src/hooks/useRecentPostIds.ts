"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const RECENT_HIGHLIGHT_DURATION_MS = 5_000;

function updateSetMembership(
  prev: ReadonlySet<string>,
  id: string,
  include: boolean
): ReadonlySet<string> {
  if (prev.has(id) === include) {
    return prev;
  }
  const next = new Set(prev);
  if (include) {
    next.add(id);
  } else {
    next.delete(id);
  }
  return next;
}

export function useRecentPostIds(): {
  recentIds: ReadonlySet<string>;
  markRecentId: (postId: string) => void;
} {
  const [recentIds, setRecentIds] = useState<ReadonlySet<string>>(
    () => new Set<string>()
  );
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map()
  );

  const markRecentId = useCallback((postId: string) => {
    const existingTimer = timersRef.current.get(postId);
    if (existingTimer !== undefined) {
      clearTimeout(existingTimer);
    }

    setRecentIds((prev) => updateSetMembership(prev, postId, true));

    const timer = setTimeout(() => {
      timersRef.current.delete(postId);
      setRecentIds((prev) => updateSetMembership(prev, postId, false));
    }, RECENT_HIGHLIGHT_DURATION_MS);

    timersRef.current.set(postId, timer);
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  return { recentIds, markRecentId };
}
