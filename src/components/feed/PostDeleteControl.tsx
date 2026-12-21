"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

interface PostDeleteControlProps {
  postId: string;
  isDeleting: boolean;
  onDelete: (postId: string) => Promise<boolean>;
}

export function PostDeleteControl({
  postId,
  isDeleting,
  onDelete,
}: PostDeleteControlProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setDeleteError(null);
    const ok = await onDelete(postId);
    if (!ok) {
      setDeleteError("Could not delete note.");
    }
  };

  if (!isConfirming) {
    return (
      <button
        type="button"
        className="wall-btn wall-btn--xs wall-btn--ghost wall-btn--danger-ghost"
        onClick={() => {
          setDeleteError(null);
          setIsConfirming(true);
        }}
      >
        <Trash2 size={13} aria-hidden="true" />
        <span>Delete</span>
      </button>
    );
  }

  return (
    <span
      className="wall-delete-confirm"
      role="group"
      aria-label="Confirm post deletion"
    >
      <button
        type="button"
        className="wall-btn wall-btn--xs wall-btn--danger"
        disabled={isDeleting}
        onClick={() => void handleConfirm()}
      >
        <span>{isDeleting ? "Deleting..." : "Confirm delete"}</span>
      </button>
      <button
        type="button"
        className="wall-btn wall-btn--xs wall-btn--ghost"
        disabled={isDeleting}
        onClick={() => {
          setDeleteError(null);
          setIsConfirming(false);
        }}
      >
        Cancel
      </button>
      {deleteError ? (
        <span className="wall-helper wall-helper--error" role="alert">
          {deleteError}
        </span>
      ) : null}
    </span>
  );
}
