"use client";

import { useState } from "react";
import Link from "next/link";
import { Radio, RotateCw } from "lucide-react";
import { ProfileBanner } from "@/components/profile/ProfileBanner";
import { ProfileSidebar } from "@/components/profile/ProfileSidebar";
import { useWallFeed } from "@/hooks/useWallFeed";
import { formatFullTimestamp, formatRelativeTime } from "@/lib/wall/formatTime";
import { filterWallPosts } from "@/lib/wall/mergePosts";
import type { WallPost } from "@/types/wall";
import { FeedSkeleton } from "./FeedSkeleton";
import { PhotoLightbox } from "./PhotoLightbox";

export function PhotosGallery() {
  const { posts, status, error, isLive, visitors, photoCount, nowMs, retry } =
    useWallFeed();
  const [lightboxPost, setLightboxPost] = useState<WallPost | null>(null);

  const photoPosts = filterWallPosts(posts, "photos");

  return (
    <div className="wall-grid">
      <ProfileSidebar visitors={visitors} photoCount={photoCount} />

      <div className="wall-main">
        <div className="wall-sheet">
          <ProfileBanner
            activePath="/photos"
            noteCount={posts.length}
            photoCount={photoCount}
            visitorCount={visitors.length}
          />

          <section
            className="wall-feed-body"
            aria-labelledby="photos-page-heading"
          >
            <div className="wall-section-head">
              <h1 id="photos-page-heading">Photos</h1>
              <div className="wall-composer-meta">
                <span
                  className={
                    isLive
                      ? "inline-flex items-center gap-1 wall-helper--ok"
                      : "inline-flex items-center gap-1"
                  }
                >
                  <Radio size={13} aria-hidden="true" />
                  <span>{isLive ? "Live" : "Connecting"}</span>
                </span>
                <span className="num">
                  {photoPosts.length}{" "}
                  {photoPosts.length === 1 ? "photo" : "photos"}
                </span>
              </div>
            </div>

            {status === "loading" ? (
              <FeedSkeleton />
            ) : status === "error" ? (
              <div className="wall-state wall-state--error" role="alert">
                <p className="wall-state-title">Could not load shared photos</p>
                <p className="wall-state-copy">
                  {error ??
                    "The photo archive could not be reached right now. Try loading it again."}
                </p>
                <div>
                  <button
                    type="button"
                    className="wall-btn wall-btn--sm"
                    onClick={retry}
                  >
                    <RotateCw size={14} aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                </div>
              </div>
            ) : photoPosts.length === 0 ? (
              <div className="wall-state">
                <p className="wall-state-title">No shared photos yet</p>
                <p className="wall-state-copy">
                  Photos attached to wall notes appear here automatically.
                </p>
                <div>
                  <Link href="/" className="wall-btn wall-btn--sm">
                    Return to wall
                  </Link>
                </div>
              </div>
            ) : (
              <div className="wall-photo-grid">
                {photoPosts.map((post) =>
                  post.image_url ? (
                    <figure key={post.id} className="wall-photo-tile">
                      <button
                        type="button"
                        className="wall-photo-trigger"
                        onClick={() => setLightboxPost(post)}
                        aria-label={`View full photo shared by ${post.author_name}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={post.image_url}
                          alt={`Photo shared by ${post.author_name}`}
                          decoding="async"
                          className="wall-post-image"
                        />
                      </button>
                      <figcaption className="wall-photo-caption">
                        <span>{post.author_name}</span>
                        <time
                          className="num"
                          dateTime={post.created_at}
                          title={formatFullTimestamp(post.created_at)}
                        >
                          {formatRelativeTime(post.created_at, nowMs)}
                        </time>
                      </figcaption>
                    </figure>
                  ) : null,
                )}
              </div>
            )}

            <PhotoLightbox
              post={lightboxPost}
              onClose={() => setLightboxPost(null)}
            />
          </section>
        </div>
      </div>
    </div>
  );
}
