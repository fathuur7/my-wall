"use client";

import { RotateCw } from "lucide-react";
import type { WallFeedFilter } from "@/types/wall";

interface WallFeedStateProps {
  kind: "error" | "empty";
  error?: string | null;
  totalPosts: number;
  activeFilter: WallFeedFilter;
  hasSearchOrAuthor: boolean;
  onRetry: () => void;
  onFocusComposer: () => void;
  onClearFilters: () => void;
  onShowAll: () => void;
}

export function WallFeedState({
  kind,
  error,
  totalPosts,
  activeFilter,
  hasSearchOrAuthor,
  onRetry,
  onFocusComposer,
  onClearFilters,
  onShowAll,
}: WallFeedStateProps) {
  if (kind === "error") {
    return (
      <div className="wall-state wall-state--error" role="alert">
        <p className="wall-state-title">Could not load wall notes</p>
        <p className="wall-state-copy">
          {error ??
            "The wall feed could not be reached right now. Try loading it again."}
        </p>
        <div>
          <button
            type="button"
            className="wall-btn wall-btn--sm"
            onClick={onRetry}
          >
            <RotateCw size={14} aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="wall-state">
      <p className="wall-state-title">
        {totalPosts === 0 ? "No notes yet" : "No matching notes"}
      </p>
      <p className="wall-state-copy">
        {totalPosts === 0
          ? "Be the first to leave a short note or photo on this wall."
          : "Clear the active filter or leave a new note above."}
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="wall-btn wall-btn--sm"
          onClick={onFocusComposer}
        >
          Write a note
        </button>
        {hasSearchOrAuthor ? (
          <button
            type="button"
            className="wall-btn wall-btn--sm wall-btn--ghost"
            onClick={onClearFilters}
          >
            Clear filter
          </button>
        ) : activeFilter !== "all" ? (
          <button
            type="button"
            className="wall-btn wall-btn--sm wall-btn--ghost"
            onClick={onShowAll}
          >
            Show all posts
          </button>
        ) : null}
      </div>
    </div>
  );
}
