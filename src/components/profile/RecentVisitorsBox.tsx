"use client";

import Link from "next/link";
import type { WallVisitor } from "@/types/wall";

interface RecentVisitorsBoxProps {
  visitors: WallVisitor[];
  activeAuthor?: string;
}

export function RecentVisitorsBox({
  visitors,
  activeAuthor,
}: RecentVisitorsBoxProps) {
  const visibleVisitors = visitors.slice(0, 6);

  return (
    <section className="wall-box" aria-labelledby="recent-visitors-heading">
      <div className="wall-box-head">
        <h2 id="recent-visitors-heading" className="wall-box-title">
          Recent Visitors
        </h2>
        <span className="wall-action-meta num">{visitors.length}</span>
      </div>

      <div className="wall-box-body">
        {visibleVisitors.length === 0 ? (
          <p className="wall-helper">Visitors appear as notes arrive.</p>
        ) : (
          <div className="wall-visitors-grid">
            {visibleVisitors.map((visitor) => {
              const isSelected = activeAuthor === visitor.name;
              const href = isSelected
                ? "/"
                : `/?author=${encodeURIComponent(visitor.name)}`;
              const firstName = visitor.name.split(/\s+/)[0] ?? visitor.name;

              return (
                <Link
                  key={visitor.name}
                  href={href}
                  className="wall-visitor-tile"
                  data-active={isSelected ? "true" : undefined}
                  title={`Show wall notes by ${visitor.name}`}
                  aria-label={`Filter wall notes by ${visitor.name}`}
                >
                  <span
                    className={`wall-avatar wall-avatar--sm wall-avatar--${visitor.toneIndex}`}
                    aria-hidden="true"
                  >
                    {visitor.initials}
                  </span>
                  <span className="wall-visitor-name">{firstName}</span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
