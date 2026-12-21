"use client";

import { Suspense, useCallback, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { WallComposer } from "@/components/composer/WallComposer";
import { ProfileBanner } from "@/components/profile/ProfileBanner";
import { ProfileSidebar } from "@/components/profile/ProfileSidebar";
import { useWallFeed } from "@/hooks/useWallFeed";
import type { WallVisitor } from "@/types/wall";
import { FeedSkeleton } from "./FeedSkeleton";
import { WallFeed } from "./WallFeed";

interface SidebarBridgeProps {
  visitors: WallVisitor[];
  photoCount: number;
  onWriteClick: () => void;
}

function ActiveAuthorSidebar({
  visitors,
  photoCount,
  onWriteClick,
}: SidebarBridgeProps) {
  const searchParams = useSearchParams();
  const activeAuthor = searchParams.get("author")?.trim() || undefined;

  return (
    <ProfileSidebar
      visitors={visitors}
      photoCount={photoCount}
      activeAuthor={activeAuthor}
      onWriteClick={onWriteClick}
    />
  );
}

export function WallWorkspace() {
  const composerTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const {
    posts,
    status,
    error,
    isLive,
    userId,
    recentIds,
    likedIds,
    likingIds,
    deletingIds,
    visitors,
    photoCount,
    nowMs,
    retry,
    prependPost,
    toggleLike,
    deletePost,
  } = useWallFeed();

  const handleFocusComposer = useCallback(() => {
    const textarea = composerTextareaRef.current;
    if (!textarea) return;
    textarea.scrollIntoView({ behavior: "smooth", block: "center" });
    textarea.focus();
  }, []);

  return (
    <div className="wall-grid">
      <Suspense
        fallback={
          <ProfileSidebar
            visitors={visitors}
            photoCount={photoCount}
            onWriteClick={handleFocusComposer}
          />
        }
      >
        <ActiveAuthorSidebar
          visitors={visitors}
          photoCount={photoCount}
          onWriteClick={handleFocusComposer}
        />
      </Suspense>

      <div className="wall-main">
        <div className="wall-sheet">
          <ProfileBanner
            activePath="/"
            asMainHeading
            noteCount={posts.length}
            photoCount={photoCount}
            visitorCount={visitors.length}
          />
          <WallComposer
            onPostCreated={prependPost}
            textareaRef={composerTextareaRef}
          />
          <Suspense fallback={<div className="wall-feed-body"><FeedSkeleton /></div>}>
            <WallFeed
              posts={posts}
              status={status}
              error={error}
              isLive={isLive}
              userId={userId}
              recentIds={recentIds}
              likedIds={likedIds}
              likingIds={likingIds}
              deletingIds={deletingIds}
              nowMs={nowMs}
              onRetry={retry}
              onToggleLike={toggleLike}
              onDeletePost={deletePost}
              onFocusComposer={handleFocusComposer}
            />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
