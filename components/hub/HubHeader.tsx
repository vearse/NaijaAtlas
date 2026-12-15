"use client";

import { useState } from "react";
import Link from "next/link";
import { HUB_NAV, type HubNavId } from "@/lib/navigation/hubNav";
import NaijaAtlasMark from "@/components/brand/NaijaAtlasMark";
import HeaderAccountCta from "@/components/auth/HeaderAccountCta";
import {
  IconClose,
  IconExplore,
  IconMenu,
  IconSearch,
  IconVote,
} from "@/components/landing/icons";

type Props = {
  /** Omitted by pages that are not a top-level hub section (e.g. `/places`). */
  active?: HubNavId;
  onSearchOpen?: () => void;
  primaryCta?: { label: string; href: string; icon?: "vote" | "explore" };
  /** Small muted line under the wordmark, e.g. "36 states · 774 LGAs · 6 regions". */
  tagline?: string;
};

const SECTION_MAP_HREF: Record<HubNavId, string> = {
  places: "/places/map",
  land: "/places/map",
  people: "/people/map",
  travel: "/travel/map",
  civic: "/civic/map/elections",
  economy: "/economy/map",
  data: "/data/map/rankings",
  learn: "/explore",
};

export default function HubHeader({
  active,
  onSearchOpen,
  primaryCta,
  tagline,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-50 bg-surface-card border-b border-border-subtle shadow-sm">
        <div className="max-w-7xl mx-auto h-16 px-4 md:px-8 flex justify-between items-center gap-4">
          <NaijaAtlasMark
            tagline={tagline}
            wordmarkClassName="font-landing-display text-headline-md font-bold text-primary-container tracking-tight leading-none"
          />

          <nav
            className="hidden md:flex items-center gap-8 h-full"
            aria-label="Sections"
          >
            {HUB_NAV.map((item) => {
              const isActive = item.id === active;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className={`text-label-md transition-colors py-4 ${
                    isActive
                      ? "border-b-2 border-primary text-primary-container font-semibold"
                      : "text-text-secondary hover:text-text-primary-container"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            {onSearchOpen && (
              <button
                type="button"
                aria-label="Search"
                onClick={onSearchOpen}
                className="w-9 h-9 rounded-full flex items-center justify-center text-text-secondary hover:text-primary-container hover:bg-primary-tint-soft border border-transparent hover:border-border-subtle transition-colors duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2"
              >
                <IconSearch className="w-[20px] h-[20px]" />
              </button>
            )}
            {primaryCta && (
              <Link
                href={primaryCta.href}
                className="hidden lg:inline-flex items-center gap-2 border border-border-subtle bg-white text-text-secondary hover:text-primary-container text-label-md px-3.5 py-2 rounded-lg shadow-sm active:scale-95 transition-colors"
              >
                {primaryCta.icon === "vote" ? (
                  <IconVote className="w-4 h-4" />
                ) : primaryCta.icon === "explore" ? (
                  <IconExplore className="w-4 h-4" />
                ) : null}
                {primaryCta.label}
              </Link>
            )}
            <HeaderAccountCta variant="solid" />
            <button
              type="button"
              aria-label="Menu"
              className="md:hidden w-9 h-9 rounded-full flex items-center justify-center text-text-secondary hover:text-primary-container hover:bg-primary-tint-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2"
              onClick={() => setMenuOpen(true)}
            >
              <IconMenu />
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-[60] md:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setMenuOpen(false)}
            aria-hidden
          />
          <nav
            className="absolute top-0 right-0 h-full w-[min(100%,300px)] bg-surface-card border-l border-border-subtle p-6 flex flex-col gap-1 overflow-y-auto"
            aria-label="Mobile sections"
          >
            <div className="flex justify-end mb-4">
              <button
                type="button"
                aria-label="Close"
                className="w-9 h-9 rounded-full flex items-center justify-center text-text-secondary hover:bg-primary-tint-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2"
                onClick={() => setMenuOpen(false)}
              >
                <IconClose />
              </button>
            </div>
            {HUB_NAV.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className={`py-3 text-headline-sm border-b border-slate-100 ${
                  item.id === active
                    ? "text-primary-container font-semibold"
                    : "text-text-primary-container"
                }`}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            <HeaderAccountCta
              variant="solid"
              className="!inline-flex w-full justify-center rounded-lg"
            />
            <Link
              href={active ? SECTION_MAP_HREF[active] : "/explore"}
              className="mt-2 text-center bg-primary-container hover:bg-primary-hover active:bg-primary-pressed text-white py-3 rounded-lg text-label-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2"
              onClick={() => setMenuOpen(false)}
            >
              Open the map
            </Link>
          </nav>
        </div>
      )}
    </>
  );
}
