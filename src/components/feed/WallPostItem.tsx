"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Check, Link2, Maximize2, ThumbsUp } from "lucide-react";
import { MOOD_ICONS } from "@/components/composer/MoodPicker";
import { WALL_MOOD_LABELS } from "@/constants/wall";
import { formatFullTimestamp, formatRelativeTime } from "@/lib/wall/formatTime";
import { getAuthorInitials, getAuthorToneIndex } from "@/lib/wall/visitors";
import { postItemVariants } from "@/motion/variants";
import type { WallPost } from "@/types/wall";
import { PostDeleteControl } from "./PostDeleteControl";

interface WallPostItemProps {
  post: WallPost;
  nowMs: number;
  isRecent?: boolean;
  isLiked: boolean;
  isLiking: boolean;
  canDelete: boolean;
  isDeleting: boolean;
  onToggleLike: (postId: string) => Promise<void>;
  onDelete: (postId: string) => Promise<boolean>;
  onSelectAuthor: (authorName: string) => void;
  onOpenPhoto: (post: WallPost) => void;
}

export function WallPostItem({
  post,
  nowMs,
  isRecent = false,
  isLiked,
  isLiking,
  canDelete,
  isDeleting,
  onToggleLike,
  onDelete,
  onSelectAuthor,
  onOpenPhoto,
}: WallPostItemProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
  }, []);

  const initials = getAuthorInitials(post.author_name);
  const toneIndex = getAuthorToneIndex(post.author_name);
  const MoodIcon = post.mood ? MOOD_ICONS[post.mood] : null;

  const handleCopyLink = () => {
    const url = `${window.location.origin}/#post-${post.id}`;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 2000);
  };

  return (
    <motion.article
      id={`post-${post.id}`}
      layout="position"
      variants={postItemVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="wall-post"
      data-recent={isRecent ? "true" : undefined}
    >
      <button
        type="button"
        className="wall-post-avatar-btn"
        onClick={() => onSelectAuthor(post.author_name)}
        aria-label={`Filter wall notes by ${post.author_name}`}
      >
        <span className={`wall-avatar wall-avatar--${toneIndex}`} aria-hidden="true">
          {initials}
        </span>
      </button>

      <div className="wall-post-col">
        <header className="wall-post-head">
          <div className="wall-post-author-row">
            <h3 className="wall-post-author">
              <button
                type="button"
                className="wall-author-link"
                onClick={() => onSelectAuthor(post.author_name)}
              >
                {post.author_name}
              </button>
            </h3>
            {post.mood && MoodIcon ? (
              <span className="wall-mood-tag">
                <MoodIcon size={12} aria-hidden="true" />
                <span>{WALL_MOOD_LABELS[post.mood]}</span>
              </span>
            ) : null}
          </div>

          <time
            className="wall-post-time num"
            dateTime={post.created_at}
            title={formatFullTimestamp(post.created_at)}
          >
            {formatRelativeTime(post.created_at, nowMs)}
          </time>
        </header>

        <p className="wall-post-body">{post.body}</p>

        {post.image_url ? (
          <figure className="wall-post-figure">
            <button
              type="button"
              className="wall-photo-trigger"
              onClick={() => onOpenPhoto(post)}
              aria-label={`View full photo shared by ${post.author_name}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.image_url}
                alt={`Photo shared by ${post.author_name}`}
                decoding="async"
                className="wall-post-image"
              />
              <span className="wall-photo-bar">
                <span>View photo</span>
                <Maximize2 size={13} aria-hidden="true" />
              </span>
            </button>
          </figure>
        ) : null}

        <footer className="wall-post-actions">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            className="wall-btn wall-btn--xs wall-btn--ghost wall-btn--like"
            data-liked={isLiked ? "true" : undefined}
            aria-pressed={isLiked}
            disabled={isLiking}
            onClick={() => void onToggleLike(post.id)}
          >
            <ThumbsUp size={13} aria-hidden="true" />
            <span>{isLiked ? "Liked" : "Like"}</span>
            {post.likes_count > 0 ? <span className="num">{post.likes_count}</span> : null}
          </motion.button>

          <button
            type="button"
            className="wall-btn wall-btn--xs wall-btn--ghost"
            onClick={handleCopyLink}
          >
            {copied ? <Check size={13} aria-hidden="true" /> : <Link2 size={13} aria-hidden="true" />}
            <span>{copied ? "Copied" : "Copy link"}</span>
          </button>

          {canDelete ? (
            <PostDeleteControl postId={post.id} isDeleting={isDeleting} onDelete={onDelete} />
          ) : null}
        </footer>
      </div>
    </motion.article>
  );
}
