"use client";

import Link from "next/link";
import { useSession } from "@/lib/auth/client";
import { useAuthUi } from "@/components/auth/AuthProvider";

type Props = {
  /** Visual style to match landing vs hub headers. */
  variant?: "pill" | "solid";
  className?: string;
};

export default function HeaderAccountCta({
  variant = "solid",
  className = "",
}: Props) {
  const { data: session, isPending } = useSession();
  const { openAuth } = useAuthUi();

  const base =
    variant === "pill"
      ? "inline-flex items-center gap-2 bg-primary-container hover:bg-primary-hover text-white font-label-md px-4 py-2 rounded-full border border-primary-container/30 shadow-sm shadow-emerald-700/20 active:scale-95 transition-colors duration-150 max-sm:px-3 max-sm:text-xs"
      : "inline-flex items-center gap-2 bg-primary-container hover:bg-[#006d40] text-white text-label-md px-3.5 py-2 rounded-lg shadow-sm active:scale-95 transition-colors";

  if (isPending) {
    return (
      <span
        className={`${base} opacity-50 ${className}`}
        aria-hidden
      >
        …
      </span>
    );
  }

  if (session?.user) {
    return (
      <Link href="/dashboard" className={`${base} ${className}`}>
        Dashboard
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() => openAuth("signup")}
      className={`${base} ${className}`}
    >
      Join Free
    </button>
  );
}
