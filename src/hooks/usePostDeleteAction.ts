"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { deleteWallPost } from "@/lib/supabase/postsApi";

function updateSetMembership(
  prev: ReadonlySet<string>,
  value: string,
  include: boolean
): ReadonlySet<string> {
  if (prev.has(value) === include) return prev;
  const next = new Set(prev);
  if (include) next.add(value);
  else next.delete(value);
  return next;
}

export interface UsePostDeleteActionResult {
  deletingIds: ReadonlySet<string>;
  deletePost: (postId: string) => Promise<boolean>;
}

export function usePostDeleteAction(
  onDeleted: (postId: string) => void
): UsePostDeleteActionResult {
  const [deletingIds, setDeletingIds] = useState<ReadonlySet<string>>(
    () => new Set<string>()
  );
  const deletingIdsRef = useRef<Set<string>>(new Set());
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const deletePost = useCallback(
    async (postId: string): Promise<boolean> => {
      const trimmedId = postId.trim();
      if (trimmedId.length === 0 || deletingIdsRef.current.has(trimmedId)) {
        return false;
      }

      deletingIdsRef.current.add(trimmedId);
      setDeletingIds((prev) => updateSetMembership(prev, trimmedId, true));

      try {
        const deletedId = await deleteWallPost(trimmedId);
        if (isMountedRef.current) {
          onDeleted(deletedId);
        }
        return true;
      } catch {
        return false;
      } finally {
        deletingIdsRef.current.delete(trimmedId);
        if (isMountedRef.current) {
          setDeletingIds((prev) => updateSetMembership(prev, trimmedId, false));
        }
      }
    },
    [onDeleted]
  );

  return { deletingIds, deletePost };
}
