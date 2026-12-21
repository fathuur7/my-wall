"use client";

import { usePathname, useRouter } from "next/navigation";
import { useAuthorName } from "@/hooks/useAuthorName";
import { getAuthorInitials } from "@/lib/wall/visitors";

const AUTHOR_INPUT_ID = "wall-author-input";

function getFirstName(fullName: string): string {
  const trimmed = fullName.trim();
  if (trimmed.length === 0) return "Guest";
  return trimmed.split(/\s+/)[0] ?? trimmed;
}

export function SessionBadge() {
  const pathname = usePathname();
  const router = useRouter();
  const { authorName } = useAuthorName();

  const initials = getAuthorInitials(authorName);
  const firstName = getFirstName(authorName);
  const displayName = authorName.trim() || "Guest";

  const handleClick = () => {
    if (pathname === "/") {
      const input = document.getElementById(AUTHOR_INPUT_ID);
      if (input instanceof HTMLInputElement) {
        input.scrollIntoView({ behavior: "smooth", block: "center" });
        input.focus();
        input.select();
        return;
      }
    }
    router.push(`/#${AUTHOR_INPUT_ID}`);
  };

  return (
    <button
      type="button"
      className="wall-session-chip"
      title="Anonymous guest session, click to edit your name"
      aria-label={`Anonymous guest session as ${displayName}. Click to edit your name`}
      onClick={handleClick}
    >
      <span className="wall-session-avatar" aria-hidden="true">
        {initials}
      </span>
      <span className="wall-session-name">{firstName}</span>
    </button>
  );
}
