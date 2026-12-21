"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { PROFILE_INFO } from "@/constants/profile";
import { WALL_NAV_ITEMS } from "@/constants/wall";
import { TRANSITION_SHORT } from "@/motion/transitions";

interface ProfileBannerProps {
  activePath: "/" | "/photos" | "/info";
  asMainHeading?: boolean;
  noteCount: number;
  photoCount: number;
  visitorCount: number;
}

export function ProfileBanner({
  activePath,
  asMainHeading = false,
  noteCount,
  photoCount,
  visitorCount,
}: ProfileBannerProps) {
  return (
    <header className="wall-banner">
      <div className="wall-banner-head">
        {asMainHeading ? (
          <h1 className="wall-banner-name">{PROFILE_INFO.fullName}</h1>
        ) : (
          <p className="wall-banner-name">{PROFILE_INFO.fullName}</p>
        )}
        <p className="wall-banner-status">{PROFILE_INFO.statusLine}</p>
      </div>

      <div className="wall-stats" aria-label="Wall activity summary">
        <span className="wall-stat-item">
          <span className="wall-stat-num num">{noteCount}</span>
          <span>{noteCount === 1 ? "note" : "notes"}</span>
        </span>
        <span className="wall-stat-item">
          <span className="wall-stat-num num">{photoCount}</span>
          <span>{photoCount === 1 ? "photo" : "photos"}</span>
        </span>
        <span className="wall-stat-item">
          <span className="wall-stat-num num">{visitorCount}</span>
          <span>{visitorCount === 1 ? "visitor" : "visitors"}</span>
        </span>
      </div>

      <nav className="wall-folder-tabs" aria-label="Profile sections">
        {WALL_NAV_ITEMS.map((item) => {
          const isActive = item.href === activePath;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="wall-folder-tab"
              data-active={isActive ? "true" : undefined}
              aria-current={isActive ? "page" : undefined}
            >
              <span>{item.label}</span>
              {isActive ? (
                <motion.span
                  layoutId="wall-folder-tab"
                  className="wall-folder-indicator"
                  transition={TRANSITION_SHORT}
                />
              ) : null}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
