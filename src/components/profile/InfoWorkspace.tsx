"use client";

import { useWallFeed } from "@/hooks/useWallFeed";
import { ProfileBanner } from "./ProfileBanner";
import { ProfileInfoSheet } from "./ProfileInfoSheet";
import { ProfileSidebar } from "./ProfileSidebar";

export function InfoWorkspace() {
  const { posts, visitors, photoCount } = useWallFeed();

  return (
    <div className="wall-grid">
      <ProfileSidebar visitors={visitors} photoCount={photoCount} />
      <div className="wall-main">
        <div className="wall-sheet">
          <ProfileBanner
            activePath="/info"
            noteCount={posts.length}
            photoCount={photoCount}
            visitorCount={visitors.length}
          />
          <ProfileInfoSheet />
        </div>
      </div>
    </div>
  );
}
