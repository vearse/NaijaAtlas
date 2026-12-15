"use client";

import { useEffect, useState } from "react";
import SectionMapHeader from "@/components/workspace/SectionMapHeader";
import type { SectionPreset } from "@/lib/map/sectionPresets";
import { parseLiveResult, type LiveEntryKind } from "@/lib/live/parseResult";
import { LIVE_PARTY_COLORS } from "@/lib/live/score";

const ADMIN_PRESET = {
  id: "elections",
  title: "Live results admin",
  subtitle: "Live results admin",
  backHref: "/civic/live",
  backLabel: "Live result",
  path: "/civic/live/admin",
  status: "Ward and polling-unit counts for APC, NDC, and ADC",
} as SectionPreset;

type StateOption = { id: string; name: string };
type WardHit = {
  stateId: string;
  lgaId: string;
  lgaName: string;
  wardName: string;
};
type SavedEntry = {
  id: string;
  kind: LiveEntryKind;
  unitLabel: string;
  apc: number;
  ndc: number;
  adc: number;
};

const EXAMPLE = `Ward: EKAN
Lga: AKOKO NORTH EAST

EKAN ILE 1 & 11, SALEMS PRY. SCH. EKAN

APC: 217
NDC: 32
ADC: 15`;

export default function LiveAdminClient() {
  const [ready, setReady] = useState<"loading" | "locked" | "open" | "unconfigured">("loading");
  const [lockError, setLockError] = useState<string | null>(null);
  const [key, setKey] = useState("");
  const [states, setStates] = useState<StateOption[]>([]);
  const [stateId, setStateId] = useState("");
  const [query, setQuery] = useState("");
  const [wards, setWards] = useState<WardHit[]>([]);
  const [selected, setSelected] = useState<WardHit | null>(null);
  const [kind, setKind] = useState<LiveEntryKind>("unit");
  const [text, setText] = useState("");
  const [entries, setEntries] = useState<SavedEntry[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const response = await fetch("/api/live/session", { cache: "no-store" });
      const body = (await response.json()) as {
        ok?: boolean;
        configured?: boolean;
        error?: string;
      };
      if (cancelled) return;
      if (!body.configured) {
        setLockError(body.error ?? null);
        setReady("unconfigured");
        return;
      }
      setReady(body.ok ? "open" : "locked");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (ready !== "open") return;
    void fetch("/api/live/meta")
      .then((response) => response.json())
      .then((body: { states: StateOption[] }) => setStates(body.states ?? []));
  }, [ready]);

  useEffect(() => {
    if (!stateId || query.trim().length < 1) {
      setWards([]);
      return;
    }
    const handle = window.setTimeout(() => {
      const params = new URLSearchParams({ state: stateId, q: query });
      void fetch(`/api/live/wards?${params}`)
        .then((response) => response.json())
        .then((body: { wards: WardHit[] }) => setWards(body.wards ?? []));
    }, 180);
    return () => window.clearTimeout(handle);
  }, [stateId, query]);

  useEffect(() => {
    if (!selected) {
      setEntries([]);
      return;
    }
    const params = new URLSearchParams({
      lgaId: selected.lgaId,
      ward: selected.wardName,
    });
    void fetch(`/api/live/entries?${params}`)
      .then((response) => response.json())
      .then((body: { entries?: SavedEntry[] }) => setEntries(body.entries ?? []));
  }, [selected]);

  const preview = text.trim() ? parseLiveResult(text, kind) : null;

  const unlock = async () => {
    setBusy(true);
    setLockError(null);
    try {
      const response = await fetch("/api/live/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "That key is not correct.");
      setReady("open");
      setKey("");
    } catch (err) {
      setLockError(err instanceof Error ? err.message : "That key is not correct.");
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!selected) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/live/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stateId: selected.stateId,
          lgaId: selected.lgaId,
          wardName: selected.wardName,
          kind,
          text,
        }),
      });
      const body = (await response.json()) as { error?: string; entries?: SavedEntry[] };
      if (!response.ok) throw new Error(body.error ?? "Could not save.");
      setEntries(body.entries ?? []);
      setText("");
      setMessage(kind === "unit" ? "Polling unit saved." : "Ward total saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-surface-canvas text-text-primary">
      <SectionMapHeader preset={ADMIN_PRESET} />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 py-6">
        {ready === "loading" && <p className="text-sm text-text-muted">Checking the key…</p>}
        {ready === "unconfigured" && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            {lockError}
          </p>
        )}
        {ready === "locked" && (
          <form
            className="space-y-3 rounded-2xl border border-border-subtle bg-surface-card p-5"
            onSubmit={(event) => {
              event.preventDefault();
              void unlock();
            }}
          >
            <label className="block text-sm font-semibold" htmlFor="live-admin-key">
              Admin key
            </label>
            <input
              id="live-admin-key"
              type="password"
              value={key}
              onChange={(event) => setKey(event.target.value)}
              autoComplete="off"
              className="w-full rounded-xl border border-border-subtle px-3 py-2 text-sm"
            />
            {lockError && <p className="text-sm text-rose-700">{lockError}</p>}
            <button
              type="submit"
              disabled={busy || key.trim().length === 0}
              className="rounded-xl bg-primary-container px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Open
            </button>
          </form>
        )}
        {ready === "open" && (
          <>
            <label className="block text-sm font-semibold" htmlFor="live-state">
              State
            </label>
            <select
              id="live-state"
              value={stateId}
              onChange={(event) => {
                setStateId(event.target.value);
                setSelected(null);
                setQuery("");
              }}
              className="w-full rounded-xl border border-border-subtle bg-white px-3 py-2 text-sm"
            >
              <option value="">Select a state</option>
              {states.map((state) => (
                <option key={state.id} value={state.id}>
                  {state.name}
                </option>
              ))}
            </select>

            <label className="block text-sm font-semibold" htmlFor="live-ward-search">
              Search ward
            </label>
            <input
              id="live-ward-search"
              value={query}
              disabled={!stateId}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Ward or LGA name"
              className="w-full rounded-xl border border-border-subtle px-3 py-2 text-sm disabled:bg-slate-50"
            />
            {wards.length > 0 && (
              <ul className="overflow-hidden rounded-xl border border-border-subtle bg-white">
                {wards.map((ward) => (
                  <li key={`${ward.lgaId}-${ward.wardName}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(ward);
                        setWards([]);
                        setQuery(ward.wardName);
                      }}
                      className="block w-full px-3 py-2 text-left text-sm hover:bg-slate-50"
                    >
                      <span className="font-semibold">{ward.wardName}</span>
                      <span className="block text-xs text-text-muted">{ward.lgaName}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {selected && (
              <div className="rounded-2xl border border-border-subtle bg-surface-card p-4">
                <p className="text-[10px] font-bold uppercase tracking-wide text-text-muted">
                  Selected
                </p>
                <p className="text-lg font-bold">{selected.wardName}</p>
                <p className="text-sm text-text-secondary">LGA: {selected.lgaName}</p>
              </div>
            )}

            <div className="flex gap-2">
              {(
                [
                  ["unit", "Polling unit"],
                  ["ward", "Ward total"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setKind(value)}
                  className={`rounded-xl px-3 py-2 text-sm font-semibold ${
                    kind === value
                      ? "bg-primary-container text-white"
                      : "border border-border-subtle bg-white text-text-secondary"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <label className="block text-sm font-semibold" htmlFor="live-paste">
              Result text
            </label>
            <textarea
              id="live-paste"
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={10}
              placeholder={EXAMPLE}
              className="w-full rounded-xl border border-border-subtle px-3 py-2 font-mono text-sm"
            />
            <p className="text-xs text-text-muted">
              APC, NDC, and ADC lines are required. The ward you selected is saved even if the
              Ward or LGA line in the text is different.
            </p>
            {preview && !preview.ok && <p className="text-sm text-rose-700">{preview.error}</p>}
            {preview?.ok && (
              <p className="text-sm text-text-secondary">
                <PartyCount party="APC" value={preview.value.apc} />
                {" · "}
                <PartyCount party="NDC" value={preview.value.ndc} />
                {" · "}
                <PartyCount party="ADC" value={preview.value.adc} />
                {preview.value.unitLabel ? ` · ${preview.value.unitLabel}` : ""}
              </p>
            )}
            {error && <p className="text-sm text-rose-700">{error}</p>}
            {message && <p className="text-sm text-emerald-800">{message}</p>}
            <button
              type="button"
              disabled={!selected || busy || !preview?.ok}
              onClick={() => void save()}
              className="rounded-xl bg-primary-container px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {busy ? "Saving…" : "Save result"}
            </button>

            {entries.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-sm font-bold">Saved for this ward</h2>
                <ul className="space-y-2">
                  {entries.map((entry) => (
                    <li
                      key={entry.id}
                      className="rounded-xl border border-border-subtle bg-white px-3 py-2 text-sm"
                    >
                      <p className="font-semibold">
                        {entry.kind === "ward" ? "Ward total" : entry.unitLabel || "Polling unit"}
                      </p>
                      <p className="text-xs text-text-muted">
                        APC {entry.apc} · NDC {entry.ndc} · ADC {entry.adc}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function PartyCount({ party, value }: { party: "APC" | "NDC" | "ADC"; value: number }) {
  return (
    <span className="font-semibold" style={{ color: LIVE_PARTY_COLORS[party] }}>
      {party} {value}
    </span>
  );
}
