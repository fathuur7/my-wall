"use client";

import { ExternalLink, MapPin } from "lucide-react";
import { PROFILE_INFO } from "@/constants/profile";
import type { WallVisitor } from "@/types/wall";
import { RecentVisitorsBox } from "./RecentVisitorsBox";
import { SidebarActions } from "./SidebarActions";

interface ProfileSidebarProps {
  visitors: WallVisitor[];
  photoCount: number;
  activeAuthor?: string;
  onWriteClick?: () => void;
}

export function ProfileSidebar({
  visitors,
  photoCount,
  activeAuthor,
  onWriteClick,
}: ProfileSidebarProps) {
  return (
    <aside className="wall-sidebar" aria-label="Profile overview">
      <div className="wall-profile-card">
        <div className="wall-profile-frame">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={PROFILE_INFO.photoPath}
            alt={PROFILE_INFO.photoAlt}
            width={PROFILE_INFO.photoWidth}
            height={PROFILE_INFO.photoHeight}
            fetchPriority="high"
            className="wall-profile-img"
          />
        </div>
        <p className="wall-profile-caption">
          <span className="inline-flex items-center gap-1">
            <MapPin size={13} aria-hidden="true" />
            <span>Surabaya, East Java</span>
          </span>
        </p>
      </div>

      <SidebarActions photoCount={photoCount} onWriteClick={onWriteClick} />

      <section className="wall-box" aria-labelledby="sidebar-info-heading">
        <div className="wall-box-head">
          <h2 id="sidebar-info-heading" className="wall-box-title">
            Information
          </h2>
        </div>
        <div className="wall-box-body">
          <dl className="wall-dl">
            {PROFILE_INFO.details.map((detail) => (
              <div key={detail.label} className="wall-dl-row">
                <dt className="wall-dl-term">{detail.label}</dt>
                <dd className="wall-dl-val">
                  {detail.href ? (
                    <a
                      href={detail.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 underline"
                    >
                      <span>{detail.value}</span>
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  ) : (
                    detail.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <RecentVisitorsBox visitors={visitors} activeAuthor={activeAuthor} />
    </aside>
  );
}
