"use client";

import LandingSearch from "@/components/landing/LandingSearch";

type Props = {
  open: boolean;
  onClose: () => void;
};

/** Centered full-app search — same chrome as the landing page (⌘K). */
export default function AppSearchOverlay({ open, onClose }: Props) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[55] flex items-start justify-center pt-[14vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Search"
    >
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <div className="relative w-full max-w-xl">
        <LandingSearch spotlightOpen onSpotlightClose={onClose} />
      </div>
    </div>
  );
}