"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_AUTHOR_NAME } from "@/constants/wall";

const AUTHOR_NAME_STORAGE_KEY = "my-wall-author-name";

const listeners = new Set<() => void>();
let memoryAuthorName: string | null = null;

function emitAuthorNameChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

function readStoredAuthorName(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage.getItem(AUTHOR_NAME_STORAGE_KEY);
  } catch {
    return null;
  }
}

function getAuthorNameSnapshot(): string {
  if (memoryAuthorName !== null) {
    return memoryAuthorName;
  }

  const stored = readStoredAuthorName();
  if (stored !== null && stored.trim().length > 0) {
    return stored;
  }

  return DEFAULT_AUTHOR_NAME;
}

function getServerAuthorNameSnapshot(): string {
  return DEFAULT_AUTHOR_NAME;
}

function subscribeAuthorName(listener: () => void): () => void {
  listeners.add(listener);

  if (typeof window === "undefined") {
    return () => {
      listeners.delete(listener);
    };
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== AUTHOR_NAME_STORAGE_KEY && event.key !== null) {
      return;
    }

    memoryAuthorName = event.newValue;
    listener();
  };

  window.addEventListener("storage", handleStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function setStoredAuthorName(next: string): void {
  memoryAuthorName = next;

  if (typeof window !== "undefined") {
    try {
      if (next.trim().length > 0) {
        window.localStorage.setItem(AUTHOR_NAME_STORAGE_KEY, next);
      } else {
        window.localStorage.removeItem(AUTHOR_NAME_STORAGE_KEY);
      }
    } catch {
      // Fall back to in-memory state when localStorage is unavailable.
    }
  }

  emitAuthorNameChange();
}

export function useAuthorName(): {
  authorName: string;
  setAuthorName: (next: string) => void;
} {
  const authorName = useSyncExternalStore(
    subscribeAuthorName,
    getAuthorNameSnapshot,
    getServerAuthorNameSnapshot
  );

  return {
    authorName,
    setAuthorName: setStoredAuthorName,
  };
}
