"use client";

import { useEffect, useState } from "react";

interface PartyIconProps {
  icon?: string | null;
  abbreviation: string;
  size?: "xs" | "sm" | "md";
  className?: string;
}

const SIZE = { xs: "h-4 w-4", sm: "h-7 w-7", md: "h-9 w-9" } as const;

export default function PartyIcon({
  icon,
  abbreviation,
  size = "sm",
  className = "",
}: PartyIconProps) {
  const dim = SIZE[size];
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [icon]);

  if (icon && !failed) {
    return (
      <img
        src={icon}
        alt=""
        className={`${dim} shrink-0 rounded-lg object-cover ring-1 ring-slate-200/80 bg-surface-card ${className}`}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
      />
    );
  }
  const textSize = size === "xs" ? "text-[6px]" : "text-[10px]";
  const radius = size === "xs" ? "rounded" : "rounded-lg";
  return (
    <span
      className={`${dim} shrink-0 ${radius} bg-slate-100 ring-1 ring-slate-200 flex items-center justify-center ${textSize} font-bold text-text-secondary ${className}`}
      aria-hidden
    >
      {abbreviation.slice(0, 4)}
    </span>
  );
}
