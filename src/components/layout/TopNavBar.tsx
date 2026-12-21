"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { WALL_NAV_ITEMS } from "@/constants/wall";
import { SessionBadge } from "./SessionBadge";
import { TopNavSearch } from "./TopNavSearch";

export function TopNavBar() {
  const pathname = usePathname();

  return (
    <header className="wall-topbar">
      <div className="wall-container wall-topbar-inner">
        <Link href="/" className="wall-brand" aria-label="My Wall home">
          <span className="wall-brand-mark" aria-hidden="true">
            w
          </span>
          <span>mywall</span>
        </Link>

        <div className="wall-topbar-main">
          <nav className="wall-nav" aria-label="Primary navigation">
            {WALL_NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="wall-nav-link"
                  data-active={isActive ? "true" : undefined}
                  aria-current={isActive ? "page" : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="wall-topbar-tools">
            <Suspense
              fallback={<div className="wall-search" aria-hidden="true" />}
            >
              <TopNavSearch />
            </Suspense>
            <SessionBadge />
          </div>
        </div>
      </div>
    </header>
  );
}
