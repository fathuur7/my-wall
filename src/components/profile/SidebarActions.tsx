"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Hand, Images, PenLine } from "lucide-react";
import { useWallPokes } from "@/hooks/useWallPokes";

interface SidebarActionsProps {
  photoCount: number;
  onWriteClick?: () => void;
}

export function SidebarActions({
  photoCount,
  onWriteClick,
}: SidebarActionsProps) {
  const { pokeCount, isPoking, hasPoked, pokeError, sendPoke } = useWallPokes();

  return (
    <div>
      <nav className="wall-action-list" aria-label="Quick actions">
        {onWriteClick ? (
          <button
            type="button"
            className="wall-action-item"
            onClick={onWriteClick}
          >
            <span className="wall-action-label">
              <PenLine size={15} aria-hidden="true" />
              <span>Write on Wall</span>
            </span>
          </button>
        ) : (
          <Link href="/#composer" className="wall-action-item">
            <span className="wall-action-label">
              <PenLine size={15} aria-hidden="true" />
              <span>Write on Wall</span>
            </span>
          </Link>
        )}

        <Link href="/photos" className="wall-action-item">
          <span className="wall-action-label">
            <Images size={15} aria-hidden="true" />
            <span>Wall Photos</span>
          </span>
          <span className="wall-action-meta num">{photoCount}</span>
        </Link>

        <button
          type="button"
          className="wall-action-item"
          disabled={isPoking}
          onClick={() => void sendPoke()}
        >
          <span className="wall-action-label">
            <motion.span
              className="inline-flex"
              animate={
                hasPoked ? { rotate: [0, -14, 14, -8, 0] } : { rotate: 0 }
              }
              transition={{ duration: 0.22 }}
            >
              <Hand size={15} aria-hidden="true" />
            </motion.span>
            <span>Poke Nur Fathur</span>
          </span>
          <span className="inline-flex items-center gap-2">
            {hasPoked ? (
              <span className="wall-action-meta wall-action-meta--ok">
                Poked
              </span>
            ) : null}
            <span className="wall-action-meta num">{pokeCount}</span>
          </span>
        </button>
      </nav>

      {pokeError ? (
        <p className="wall-helper wall-helper--error mt-1" role="alert">
          {pokeError}
        </p>
      ) : null}
    </div>
  );
}
