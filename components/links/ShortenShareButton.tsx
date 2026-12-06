"use client";

import { useState } from "react";
import { useSession } from "@/lib/auth/client";
import { useAuthUi } from "@/components/auth/AuthProvider";

type Props = {
  /** Absolute or relative map share URL / path. */
  path: string;
  label?: string;
  className?: string;
};

export default function ShortenShareButton({
  path,
  label,
  className = "",
}: Props) {
  const { data: session } = useSession();
  const { openAuth } = useAuthUi();
  const [shortUrl, setShortUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onShorten() {
    setError(null);
    if (!session?.user) {
      openAuth("signin");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path, label }),
      });
      const data = (await res.json()) as {
        error?: string;
        link?: { code: string };
      };
      if (!res.ok || !data.link) {
        setError(data.error ?? "Could not create short link.");
        return;
      }
      const url = `${window.location.origin}/s/${data.link.code}`;
      setShortUrl(url);
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      } catch {
        /* clipboard may be blocked */
      }
    } catch {
      setError("Could not create short link.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`space-y-2 ${className}`}>
      <button
        type="button"
        onClick={() => void onShorten()}
        disabled={busy}
        className="inline-flex items-center justify-center rounded-lg border border-border-subtle bg-white px-3 py-2 text-xs font-semibold text-text-secondary hover:border-primary-container/40 hover:text-primary disabled:opacity-60"
      >
        {busy ? "Creating…" : shortUrl ? "Copy short link again" : "Shorten link"}
      </button>
      {shortUrl && (
        <p className="break-all text-xs text-text-secondary">
          {copied ? "Copied: " : ""}
          <a href={shortUrl} className="font-semibold text-primary underline">
            {shortUrl}
          </a>
        </p>
      )}
      {error && <p className="text-xs text-rose-700">{error}</p>}
    </div>
  );
}
