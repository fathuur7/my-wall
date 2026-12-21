"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence } from "motion/react";
import { Radio, X } from "lucide-react";
import { WALL_FEED_FILTER_OPTIONS } from "@/constants/wall";
import { searchAndFilterPosts } from "@/lib/wall/mergePosts";
import type { WallFeedFilter, WallFeedStatus, WallPost } from "@/types/wall";
import { FeedSkeleton } from "./FeedSkeleton";
import { PhotoLightbox } from "./PhotoLightbox";
import { WallFeedState } from "./WallFeedState";
import { WallPostItem } from "./WallPostItem";

interface WallFeedProps {
  posts: WallPost[];
  status: WallFeedStatus;
  error: string | null;
  isLive: boolean;
  userId: string | null;
  recentIds: ReadonlySet<string>;
  likedIds: ReadonlySet<string>;
  likingIds: ReadonlySet<string>;
  deletingIds: ReadonlySet<string>;
  nowMs: number;
  onRetry: () => void;
  onToggleLike: (postId: string) => Promise<void>;
  onDeletePost: (postId: string) => Promise<boolean>;
  onFocusComposer: () => void;
}

function parseFilter(raw: string | null): WallFeedFilter {
  return raw === "photos" || raw === "notes" ? raw : "all";
}

export function WallFeed({
  posts,
  status,
  error,
  isLive,
  userId,
  recentIds,
  likedIds,
  likingIds,
  deletingIds,
  nowMs,
  onRetry,
  onToggleLike,
  onDeletePost,
  onFocusComposer,
}: WallFeedProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [lightboxPost, setLightboxPost] = useState<WallPost | null>(null);

  const activeFilter = parseFilter(searchParams.get("filter"));
  const searchQuery = searchParams.get("q")?.trim() ?? "";
  const authorFilter = searchParams.get("author")?.trim() ?? "";
  const hasSearchOrAuthor = Boolean(searchQuery || authorFilter);

  const filteredPosts = searchAndFilterPosts(posts, {
    filter: activeFilter,
    query: searchQuery || undefined,
    author: authorFilter || undefined,
  });

  const updateParams = (mutate: (params: URLSearchParams) => void) => {
    const params = new URLSearchParams(searchParams.toString());
    mutate(params);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const handleFilterChange = (next: WallFeedFilter) =>
    updateParams((p) => (next === "all" ? p.delete("filter") : p.set("filter", next)));

  const handleSelectAuthor = (name: string) =>
    updateParams((p) => (p.get("author") === name ? p.delete("author") : p.set("author", name)));

  const handleClearFilters = () =>
    updateParams((p) => { p.delete("q"); p.delete("author"); });

  return (
    <section className="wall-feed-body" aria-labelledby="wall-feed-heading">
      <div className="wall-section-head">
        <h2 id="wall-feed-heading">Recent notes</h2>
        <div className="wall-composer-meta">
          <span className={isLive ? "inline-flex items-center gap-1 wall-helper--ok" : "inline-flex items-center gap-1"}>
            <Radio size={13} aria-hidden="true" />
            <span>{isLive ? "Live" : "Connecting"}</span>
          </span>
          <span className="num">
            {filteredPosts.length} {filteredPosts.length === 1 ? "note" : "notes"}
          </span>
        </div>
      </div>

      <div className="wall-filter-bar" role="tablist" aria-label="Filter wall notes">
        {WALL_FEED_FILTER_OPTIONS.map((option) => {
          const isActive = activeFilter === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className="wall-filter-tab"
              data-active={isActive ? "true" : undefined}
              onClick={() => handleFilterChange(option.id)}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {hasSearchOrAuthor ? (
        <div className="wall-active-filter">
          <span>
            {authorFilter && searchQuery
              ? `Showing notes by ${authorFilter} matching "${searchQuery}"`
              : authorFilter
                ? `Showing notes by ${authorFilter}`
                : `Search results for "${searchQuery}"`}
          </span>
          <button type="button" className="wall-btn wall-btn--xs" onClick={handleClearFilters}>
            <X size={13} aria-hidden="true" />
            <span>Clear filter</span>
          </button>
        </div>
      ) : null}

      {status === "loading" ? (
        <FeedSkeleton />
      ) : status === "error" || filteredPosts.length === 0 ? (
        <WallFeedState
          kind={status === "error" ? "error" : "empty"}
          error={error}
          totalPosts={posts.length}
          activeFilter={activeFilter}
          hasSearchOrAuthor={hasSearchOrAuthor}
          onRetry={onRetry}
          onFocusComposer={onFocusComposer}
          onClearFilters={handleClearFilters}
          onShowAll={() => handleFilterChange("all")}
        />
      ) : (
        <div className="wall-feed">
          <AnimatePresence initial={false}>
            {filteredPosts.map((post) => (
              <WallPostItem
                key={post.id}
                post={post}
                nowMs={nowMs}
                isRecent={recentIds.has(post.id)}
                isLiked={likedIds.has(post.id)}
                isLiking={likingIds.has(post.id)}
                canDelete={Boolean(userId && post.owner_id === userId)}
                isDeleting={deletingIds.has(post.id)}
                onToggleLike={onToggleLike}
                onDelete={onDeletePost}
                onSelectAuthor={handleSelectAuthor}
                onOpenPhoto={setLightboxPost}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      <PhotoLightbox post={lightboxPost} onClose={() => setLightboxPost(null)} />
    </section>
  );
}
