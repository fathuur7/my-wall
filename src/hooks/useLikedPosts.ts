"use client";

import { useCallback, useSyncExternalStore } from "react";

const LIKED_IDS_STORAGE_KEY = "my-wall-liked-ids";
const MAX_STORED_LIKES = 500;
const EMPTY_LIKED_SET: ReadonlySet<string> = new Set<string>();

const listeners = new Set<() => void>();
let memoryRaw: string | null = null;
let hasMemoryOverride = false;
let cachedRaw: string | null = null;
let cachedSet: ReadonlySet<string> = EMPTY_LIKED_SET;

function emitLikedChange(): void {
  for (const listener of listeners) listener();
}

function readRawFromStorage(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(LIKED_IDS_STORAGE_KEY);
  } catch {
    return null;
  }
}

function parseLikedIds(raw: string | null): ReadonlySet<string> {
  if (raw === null || raw.trim().length === 0) return EMPTY_LIKED_SET;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_LIKED_SET;
    const next = new Set<string>();
    for (const item of parsed) {
      if (typeof item === "string" && item.trim().length > 0) next.add(item);
    }
    return next.size > 0 ? next : EMPTY_LIKED_SET;
  } catch {
    return EMPTY_LIKED_SET;
  }
}

function getLikedIdsSnapshot(): ReadonlySet<string> {
  const raw = hasMemoryOverride ? memoryRaw : readRawFromStorage();
  if (raw === cachedRaw) return cachedSet;
  cachedRaw = raw;
  cachedSet = parseLikedIds(raw);
  return cachedSet;
}

function getServerLikedIdsSnapshot(): ReadonlySet<string> {
  return EMPTY_LIKED_SET;
}

function subscribeLikedIds(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window === "undefined") {
    return () => listeners.delete(listener);
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== LIKED_IDS_STORAGE_KEY && event.key !== null) return;
    hasMemoryOverride = true;
    memoryRaw = event.newValue;
    listener();
  };

  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function markPostLiked(id: string, liked: boolean): void {
  const trimmedId = id.trim();
  if (trimmedId.length === 0) return;

  const current = getLikedIdsSnapshot();
  if (current.has(trimmedId) === liked) return;

  const nextList = Array.from(current).filter((item) => item !== trimmedId);
  if (liked) nextList.push(trimmedId);
  const trimmedList =
    nextList.length > MAX_STORED_LIKES
      ? nextList.slice(nextList.length - MAX_STORED_LIKES)
      : nextList;

  const serialized = JSON.stringify(trimmedList);
  hasMemoryOverride = true;
  memoryRaw = serialized;
  cachedRaw = serialized;
  cachedSet = trimmedList.length > 0 ? new Set(trimmedList) : EMPTY_LIKED_SET;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LIKED_IDS_STORAGE_KEY, serialized);
    } catch {
      // Retain in-memory likes when localStorage is unavailable.
    }
  }
  emitLikedChange();
}

export function useLikedPosts(): {
  likedIds: ReadonlySet<string>;
  isLiked: (id: string) => boolean;
  markLiked: (id: string, liked: boolean) => void;
} {
  const likedIds = useSyncExternalStore(
    subscribeLikedIds,
    getLikedIdsSnapshot,
    getServerLikedIdsSnapshot
  );

  const isLiked = useCallback((id: string) => likedIds.has(id), [likedIds]);
  return { likedIds, isLiked, markLiked: markPostLiked };
}
