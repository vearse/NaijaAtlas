"use client";

import { useEffect, useRef, useState } from "react";
import ShortenShareButton from "@/components/links/ShortenShareButton";
import SpeculationShareMapPreview, { shareMapToPngBlob } from "@/components/election/SpeculationShareMapPreview";
import { useSession } from "@/lib/auth/client";
import { createShortLinkClient } from "@/lib/links/createShortLinkClient";
import { formatShare } from "@/lib/election/zoneAggregate";
import type { NationalAggregate } from "@/lib/speculation/types";
import type { StateLocation } from "@/types/location";

export default function ShareScenarioModal({
  open,
  url,
  onClose,
  aggregate = null,
  states = [],
  winnerParty = null,
  winnerShare = null,
}: {
  open: boolean;
  url: string;
  onClose: () => void;
  aggregate?: NationalAggregate | null;
  states?: StateLocation[];
  winnerParty?: string | null;
  winnerShare?: number | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const { data: session } = useSession();
  const signedIn = Boolean(session?.user);
  const [copied, setCopied] = useState<"link" | "text" | "image" | null>(null);
  const [busy, setBusy] = useState<"link" | "text" | "image" | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setCopied(null);
      setCopyError(null);
      return;
    }
    inputRef.current?.focus();
    inputRef.current?.select();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const winner = winnerParty ?? aggregate?.leader?.party ?? null;
  const share = winnerShare ?? aggregate?.leader?.share ?? null;

  const resolveUrl = async () => {
    if (!signedIn) return url;
    const result = await createShortLinkClient(url, "Election speculation");
    if (!result.ok) throw new Error(result.error);
    return result.url;
  };

  const shareMessage = async () => {
    const shareUrl = await resolveUrl();
    const winnerText = winner
      ? ` My current projected winner is ${winner}${share != null ? ` (${formatShare(share)})` : ""}.`
      : "";
    const text = `I just created my 2027 election scenario on NaijaAtlas.${winnerText} ${shareUrl}`;
    return { text, shareUrl };
  };

  const copyShareText = async () => {
    setCopyError(null);
    setBusy("text");
    try {
      const { text, shareUrl } = await shareMessage();
      await navigator.clipboard.writeText(text);
      if (inputRef.current) inputRef.current.value = shareUrl;
      setCopied("text");
    } catch (error) {
      setCopyError(error instanceof Error ? error.message : "Could not copy.");
      setCopied(null);
    } finally {
      setBusy(null);
    }
  };

  const copyImage = async () => {
    setCopyError(null);
    setBusy("image");
    try {
      if (!previewRef.current) throw new Error("Map preview is not ready.");
      const blob = await shareMapToPngBlob(previewRef.current);

      const clipboardItemCtor = (window as unknown as { ClipboardItem?: typeof ClipboardItem }).ClipboardItem;
      if (navigator.clipboard?.write && clipboardItemCtor) {
        try {
          await navigator.clipboard.write([new clipboardItemCtor({ "image/png": blob })]);
          setCopied("image");
          return;
        } catch {
          // fall through to download
        }
      }

      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "naijaatlas-2027-scenario.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(a.href);
      setCopied("image");
      setCopyError("Image downloaded (clipboard image not supported here).");
    } catch (error) {
      setCopyError(error instanceof Error ? error.message : "Could not copy image.");
      setCopied(null);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <button
        type="button"
        aria-label="Close share dialog"
        className="fixed inset-0 z-[120] bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="pointer-events-none fixed inset-0 z-[120] flex items-center justify-center p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-scenario-title"
          className="pointer-events-auto w-full max-w-lg rounded-2xl border border-border-subtle bg-surface-card p-5 shadow-2xl animate-scale-in"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="share-scenario-title" className="text-lg font-bold text-text-primary">
                Share scenario
              </h2>
              <p className="mt-1 text-xs text-text-muted">
                Anyone with this link can open the same speculation scenario.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xl leading-none text-text-muted hover:bg-slate-100 hover:text-text-primary"
            >
              ×
            </button>
          </div>

          {aggregate && (
            <div className="mt-4">
              <SpeculationShareMapPreview
                ref={previewRef}
                aggregate={aggregate}
                states={states}
                winnerParty={winner}
                winnerShare={share}
                className="w-full"
              />
            </div>
          )}

          <input
            ref={inputRef}
            readOnly
            value={url}
            onFocus={(event) => event.currentTarget.select()}
            className="mt-4 w-full rounded-xl border border-border-subtle bg-slate-50 px-3 py-2 text-xs text-text-secondary"
            aria-label="Scenario link"
          />

          <div className="mt-4 space-y-3">
            {!signedIn && <ShortenShareButton path={url} label="Election speculation" />}
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-border-subtle px-3 py-2 text-sm font-semibold text-text-secondary hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void copyImage()}
                className="rounded-xl border border-primary/20 bg-white px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/5 disabled:opacity-60"
              >
                {copied === "image" ? "Image copied" : busy === "image" ? "Copying…" : "Copy image"}
              </button>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void copyShareText()}
                className="rounded-xl bg-primary-container px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary disabled:opacity-60"
              >
                {copied === "text" ? "Copied" : busy === "text" ? "Copying…" : "Share"}
              </button>
            </div>
            {copyError && <p className="text-xs text-amber-700">{copyError}</p>}
          </div>
        </div>
      </div>
    </>
  );
}
