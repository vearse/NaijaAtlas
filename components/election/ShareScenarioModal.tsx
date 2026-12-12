"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import PartyIcon from "@/components/election/PartyIcon";
import ShortenShareButton from "@/components/links/ShortenShareButton";
import SpeculationShareMapPreview from "@/components/election/SpeculationShareMapPreview";
import { useSession } from "@/lib/auth/client";
import { createShortLinkClient } from "@/lib/links/createShortLinkClient";
import { colorForParty } from "@/lib/speculation/constants";
import { formatShare } from "@/lib/election/zoneAggregate";
import type { NationalAggregate } from "@/lib/speculation/types";

export default function ShareScenarioModal({
  open,
  url,
  onClose,
  aggregate = null,
  winnerParty = null,
  winnerShare = null,
  partyIcon = null,
}: {
  open: boolean;
  url: string;
  onClose: () => void;
  aggregate?: NationalAggregate | null;
  winnerParty?: string | null;
  winnerShare?: number | null;
  partyIcon?: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { data: session } = useSession();
  const signedIn = Boolean(session?.user);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setCopied(false);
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

  const copyLink = async () => {
    setCopyError(null);
    setBusy(true);
    try {
      let text = url;
      if (signedIn) {
        const result = await createShortLinkClient(url, "Election speculation");
        if (!result.ok) throw new Error(result.error);
        text = result.url;
      }
      await navigator.clipboard.writeText(text);
      if (inputRef.current) inputRef.current.value = text;
      setCopied(true);
    } catch (error) {
      setCopyError(
        error instanceof Error ? error.message : "Could not copy link."
      );
      inputRef.current?.focus();
      inputRef.current?.select();
      setCopied(false);
    } finally {
      setBusy(false);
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
              <h2
                id="share-scenario-title"
                className="text-lg font-bold text-text-primary"
              >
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
            <div className="mt-4 overflow-hidden rounded-xl border border-border-subtle bg-slate-50">
              <SpeculationShareMapPreview
                aggregate={aggregate}
                className="aspect-[4/3] w-full"
              />
              <div className="flex items-center justify-between gap-3 border-t border-border-subtle bg-white px-3 py-3">
                <div className="flex min-w-0 items-center gap-2">
                  {winner ? (
                    <>
                      <PartyIcon
                        icon={partyIcon}
                        abbreviation={winner}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-text-muted">
                          Scenario winner
                        </p>
                        <p
                          className="truncate text-sm font-bold"
                          style={{ color: colorForParty(winner) }}
                        >
                          {winner}
                        </p>
                        {share != null && (
                          <p className="text-[10px] tabular-nums text-text-muted">
                            {formatShare(share)} of projected votes
                          </p>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-text-muted">No winner yet</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Image
                    src="/logo.jpeg"
                    alt="Naija Atlas"
                    width={28}
                    height={28}
                    className="h-7 w-7 rounded-md border border-emerald-600/25 object-cover"
                  />
                  <span className="text-xs font-extrabold tracking-tight text-primary">
                    NaijaAtlas
                  </span>
                </div>
              </div>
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
            {!signedIn && (
              <ShortenShareButton path={url} label="Election speculation" />
            )}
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
                disabled={busy}
                onClick={() => void copyLink()}
                className="rounded-xl bg-primary-container px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary disabled:opacity-60"
              >
                {copied ? "Link copied" : busy ? "Copying…" : "Copy link"}
              </button>
            </div>
            {copyError && <p className="text-xs text-rose-700">{copyError}</p>}
          </div>
        </div>
      </div>
    </>
  );
}
