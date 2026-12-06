"use client";

import { useState } from "react";
import { useSession } from "@/lib/auth/client";
import { useAuthUi } from "@/components/auth/AuthProvider";
import type { SaveKind } from "@/lib/db/schema";

type Props = {
  kind: SaveKind;
  entityId: string;
  title: string;
  href?: string;
  details?: Record<string, unknown>;
  className?: string;
};

export default function SaveButton({
  kind,
  entityId,
  title,
  href,
  details,
  className = "",
}: Props) {
  const { data: session } = useSession();
  const { openAuth } = useAuthUi();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSave() {
    setError(null);
    if (!session?.user) {
      openAuth("signup");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/saves", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, entityId, title, href, details }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not save.");
        return;
      }
      setSaved(true);
    } catch {
      setError("Could not save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className={`inline-flex flex-col items-start gap-1 ${className}`}>
      <button
        type="button"
        onClick={() => void onSave()}
        disabled={busy || saved}
        className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-card px-3 py-1.5 text-xs font-semibold text-text-secondary transition-colors hover:border-primary-container/40 hover:text-primary disabled:opacity-70"
      >
        {saved ? "Saved" : busy ? "Saving…" : "Save"}
      </button>
      {error && <span className="text-[11px] text-rose-700">{error}</span>}
    </span>
  );
}
