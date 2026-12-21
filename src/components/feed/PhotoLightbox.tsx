"use client";

import { useEffect, useId, useRef, type MouseEvent, type SyntheticEvent } from "react";
import { X } from "lucide-react";
import { formatFullTimestamp } from "@/lib/wall/formatTime";
import type { WallPost } from "@/types/wall";

interface PhotoLightboxProps {
  post: WallPost | null;
  onClose: () => void;
}

export function PhotoLightbox({ post, onClose }: PhotoLightboxProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (post && post.image_url) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [post]);

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    onClose();
  };

  const handleDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current) {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="wall-lightbox"
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClick={handleDialogClick}
    >
      {post && post.image_url ? (
        <div>
          <header className="wall-lightbox-bar">
            <div className="flex flex-col gap-0.5 min-w-0">
              <h2 id={titleId} className="wall-post-author">
                {post.author_name}
              </h2>
              <time className="wall-post-time num" dateTime={post.created_at}>
                {formatFullTimestamp(post.created_at)}
              </time>
            </div>
            <button
              type="button"
              className="wall-btn wall-btn--sm"
              onClick={onClose}
            >
              <X size={14} aria-hidden="true" />
              <span>Close</span>
            </button>
          </header>

          <div className="wall-lightbox-media">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.image_url}
              alt={`Photo shared by ${post.author_name}`}
              className="wall-lightbox-img"
            />
          </div>

          <div className="wall-lightbox-caption">
            <p className="wall-post-body">{post.body}</p>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
