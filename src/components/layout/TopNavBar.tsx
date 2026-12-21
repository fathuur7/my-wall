"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { WALL_NAV_ITEMS } from "@/constants/wall";
import { TopNavSearch } from "./TopNavSearch";

export function TopNavBar() {
  const pathname = usePathname();

  return (
    <header className="wall-topbar">
      <div className="wall-container wall-topbar-inner">
        <Link href="/" className="wall-brand" aria-label="My Wall home">
          <span>mywall</span>
        </Link>

        <Suspense fallback={<div className="wall-search" aria-hidden="true" />}>
          <TopNavSearch />
        </Suspense>

        <nav className="wall-nav" aria-label="Primary navigation">
          {WALL_NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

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
      </div>
    </header>
  );
}
