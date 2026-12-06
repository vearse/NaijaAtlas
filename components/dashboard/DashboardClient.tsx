"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { NIGERIA_STATE_PATHS, NIGERIA_VIEW_BOX } from "@/data/geo/hubThumbs";
import { authClient } from "@/lib/auth/client";
import {
  isValidPreferredName,
  normalizePreferredName,
} from "@/lib/auth/names";

type MeResponse = {
  user: {
    id: string;
    email: string;
    name: string;
    preferredName: string;
    country?: string | null;
  };
  learn: {
    runs: number;
    xp: number;
    bestPct: number;
    bestScore: number;
    regionsPlayed: number;
    dailyCompletedToday: number;
    dailyToday: { pct: number; score: number; correct: number; total: number } | null;
    hardBest: { pct: number; score: number } | null;
  };
};

type SaveRow = {
  id: string;
  kind: string;
  entityId: string;
  title: string;
  href: string | null;
  createdAt: string;
};

type LinkRow = {
  id: string;
  code: string;
  path: string;
  label: string | null;
  clicks: number;
  createdAt: string;
};

const KIND_LABEL: Record<string, string> = {
  cultural: "Cultural Groups",
  travel: "Travel Festivals",
  resources: "Resources",
  place: "Places",
};

function savedAgo(iso: string) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (d < 1) return "today";
  if (d === 1) return "1d ago";
  return `${d}d ago`;
}

function chipForPath(path: string): string {
  if (path.startsWith("/civic")) return "Civic";
  if (path.startsWith("/places")) return "Places";
  if (path.includes("speculation")) return "Speculation";
  return "Share";
}

export default function DashboardClient({
  initialMe,
}: {
  initialMe: MeResponse;
}) {
  const router = useRouter();
  const [me, setMe] = useState(initialMe);
  const [saves, setSaves] = useState<SaveRow[]>([]);
  const [links, setLinks] = useState<LinkRow[]>([]);
  const [name, setName] = useState(initialMe.user.name);
  const [preferredName, setPreferredName] = useState(
    initialMe.user.preferredName
  );
  const [country, setCountry] = useState(initialMe.user.country ?? "");
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [copyId, setCopyId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [previewEmpty, setPreviewEmpty] = useState(false);

  const xpTarget = 5000;
  const xpPct = Math.min(100, Math.round((me.learn.xp / xpTarget) * 100));

  const loadLists = useCallback(async () => {
    const [savesRes, linksRes] = await Promise.all([
      fetch("/api/saves"),
      fetch("/api/links"),
    ]);
    if (savesRes.ok) {
      const data = (await savesRes.json()) as { saves: SaveRow[] };
      setSaves(data.saves);
    }
    if (linksRes.ok) {
      const data = (await linksRes.json()) as { links: LinkRow[] };
      setLinks(data.links);
    }
  }, []);

  useEffect(() => {
    void loadLists();
  }, [loadLists]);

  const origin = useMemo(() => {
    if (typeof window === "undefined") return "";
    return window.location.origin;
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    const preferred = normalizePreferredName(preferredName);
    if (!isValidPreferredName(preferred)) {
      setProfileMsg("Preferred name looks invalid.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          preferredName: preferred,
          country: country.trim() || null,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        user?: MeResponse["user"];
      };
      if (!res.ok || !data.user) {
        setProfileMsg(data.error ?? "Could not update profile.");
        return;
      }
      setMe((m) => ({ ...m, user: data.user! }));
      setPreferredName(data.user.preferredName);
      setProfileMsg("Profile updated.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function copyLink(code: string, id: string) {
    const url = `${origin}/s/${code}`;
    await navigator.clipboard.writeText(url);
    setCopyId(id);
    setTimeout(() => setCopyId(null), 2000);
  }

  async function onSignOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-8 md:px-8">
      <header className="relative mb-8 overflow-hidden rounded-2xl border border-border-subtle bg-surface-card px-6 py-7 shadow-sm">
        <div
          className="pointer-events-none absolute -right-6 -top-8 h-48 w-56 opacity-[0.12]"
          aria-hidden
        >
          <NigeriaWatermark />
        </div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-container">
          Account
        </p>
        <h1 className="mt-2 font-landing-display text-headline-xl font-bold text-text-primary">
          Welcome back, {me.user.preferredName}.
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Your journey through Nigeria continues.
        </p>
      </header>

      <div className="relative grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          <section className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
                  Civic & geography mastery
                </p>
                <h2 className="mt-1 font-landing-display text-headline-sm font-bold text-text-primary">
                  Learn
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/learn/play?mode=classic&diff=hard"
                  className="inline-flex items-center gap-1 rounded-xl bg-primary-container px-3 py-2 text-xs font-semibold text-white hover:bg-[#006d40]"
                >
                  Play Hard
                </Link>
                <Link
                  href="/learn/play?mode=daily&autostart=1"
                  className="rounded-xl border border-border-subtle px-3 py-2 text-xs font-semibold text-text-secondary hover:text-primary"
                >
                  Daily Challenge
                </Link>
                <Link
                  href="/learn/leaderboard"
                  className="rounded-xl border border-border-subtle px-3 py-2 text-xs font-semibold text-text-secondary hover:text-primary"
                >
                  Leaderboard
                </Link>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="XP earned"
                value={`${me.learn.xp.toLocaleString("en-NG")} XP`}
                sub={
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-primary-container"
                      style={{ width: `${xpPct}%` }}
                    />
                  </div>
                }
              />
              <StatCard
                label="Synced runs"
                value={`${me.learn.runs} runs`}
                sub={
                  <span className="text-xs text-text-muted">
                    Across {me.learn.regionsPlayed || me.learn.runs > 0 ? me.learn.regionsPlayed : 0} modes
                  </span>
                }
              />
              <StatCard
                label="Best score"
                value={
                  me.learn.hardBest
                    ? `${me.learn.hardBest.pct}%`
                    : `${me.learn.bestPct}%`
                }
                sub={
                  <span className="text-xs text-emerald-700">
                    {me.learn.bestScore.toLocaleString("en-NG")} pts peak
                  </span>
                }
              />
              <StatCard
                label="Daily challenge"
                tone="green"
                value={`${Math.min(me.learn.dailyCompletedToday, 5)}/5`}
                hint="completed today"
                sub={
                  <div className="mt-2 flex gap-1">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <span
                        key={i}
                        className={`h-1.5 flex-1 rounded-full ${
                          i <= me.learn.dailyCompletedToday
                            ? "bg-primary-container"
                            : "bg-slate-100"
                        }`}
                      />
                    ))}
                  </div>
                }
              />
            </div>
          </section>

          <section className="rounded-2xl border border-border-subtle bg-surface-card p-6 shadow-sm">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
                  Discovery collection
                </p>
                <h2 className="mt-1 font-landing-display text-headline-sm font-bold text-text-primary">
                  Saves
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewEmpty((v) => !v)}
                className="text-xs font-semibold text-text-muted hover:text-primary"
              >
                {previewEmpty ? "Show saves" : "Preview empty state"}
              </button>
            </div>
            {saves.length === 0 || previewEmpty ? (
              <EmptySaves />
            ) : (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {saves.map((s) => {
                  const card = (
                    <>
                      <span className="h-14 w-14 shrink-0 rounded-xl bg-gradient-to-br from-emerald-100 to-slate-200" />
                      <span className="min-w-0">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${KIND_CHIP[s.kind] ?? "bg-slate-100 text-slate-600"}`}
                        >
                          {KIND_LABEL[s.kind] ?? s.kind}
                        </span>
                        <span className="mt-1 block truncate font-semibold text-text-primary">
                          {s.title}
                        </span>
                        <span className="mt-0.5 block text-xs text-text-muted">
                          Saved {savedAgo(s.createdAt)}
                        </span>
                      </span>
                    </>
                  );
                  return (
                    <li key={s.id}>
                      {s.href ? (
                        <Link
                          href={s.href}
                          className="flex items-center gap-3 rounded-2xl border border-border-subtle bg-white p-3 shadow-sm hover:border-primary/40"
                        >
                          {card}
                        </Link>
                      ) : (
                        <div className="flex items-center gap-3 rounded-2xl border border-border-subtle bg-white p-3 shadow-sm">
                          {card}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-border-subtle bg-surface-card p-5 shadow-sm">
            <ShortLinksHeader count={links.length} />
            {links.length === 0 ? (
              <p className="mt-4 text-sm leading-relaxed text-text-muted">
                No short links created yet. Share any map or civic view to
                generate a compact link.
              </p>
            ) : (
              <ul className="mt-4 space-y-4">
                {links.map((l) => (
                  <li key={l.id} className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-text-primary">
                        {l.label ?? l.path.split("?")[0]}
                        <span
                          className={`ml-2 inline-block rounded-full px-1.5 py-0.5 align-middle text-[10px] font-semibold ${CHIP_TONE[chipForPath(l.path)] ?? "bg-slate-100 text-slate-600"}`}
                        >
                          {chipForPath(l.path)}
                        </span>
                      </p>
                      <p className="mt-0.5 truncate text-xs text-text-muted">
                        naijaatlas.ng/s/{l.code}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void copyLink(l.code, l.id)}
                      className="shrink-0 rounded-lg border border-border-subtle px-2.5 py-1.5 text-[11px] font-semibold text-text-secondary hover:border-primary hover:text-primary"
                    >
                      {copyId === l.id ? "Copied" : "Copy link"}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-border-subtle bg-surface-card p-5 shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
              Account details
            </p>
            <h2 className="mt-1 font-landing-display text-headline-sm font-bold text-text-primary">
              Profile
            </h2>
            <form className="mt-4 space-y-3" onSubmit={(e) => void saveProfile(e)}>
              <label className="block">
                <span className="text-xs font-semibold text-text-secondary">
                  Full name
                </span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border-subtle px-3 py-2 text-sm outline-none focus:border-primary-container"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-text-secondary">
                  Preferred name
                </span>
                <input
                  value={preferredName}
                  onChange={(e) => setPreferredName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border-subtle px-3 py-2 text-sm outline-none focus:border-primary-container"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-text-secondary">
                  Country (optional, public on leaderboard)
                </span>
                <input
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="Nigeria"
                  className="mt-1 w-full rounded-xl border border-border-subtle px-3 py-2 text-sm outline-none focus:border-primary-container"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-text-secondary">
                  Email
                </span>
                <input
                  readOnly
                  value={me.user.email}
                  className="mt-1 w-full rounded-xl border border-border-subtle bg-slate-50 px-3 py-2 text-sm text-text-secondary"
                />
              </label>
              {profileMsg && (
                <p className="text-xs text-text-secondary">{profileMsg}</p>
              )}
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-primary-container px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#006d40] disabled:opacity-60"
              >
                Save profile
              </button>
            </form>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted hover:text-rose-700"
            >
              <span aria-hidden>↪</span> Sign out
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
}

const KIND_CHIP: Record<string, string> = {
  cultural: "bg-amber-100 text-amber-800",
  travel: "bg-rose-100 text-rose-700",
  resources: "bg-emerald-100 text-emerald-800",
  place: "bg-teal-100 text-teal-800",
};

const CHIP_TONE: Record<string, string> = {
  Places: "bg-emerald-100 text-emerald-800",
  Civic: "bg-rose-100 text-rose-700",
  Speculation: "bg-teal-100 text-teal-800",
  Share: "bg-slate-100 text-slate-600",
};

function StatCard({
  label,
  value,
  hint,
  tone = "default",
  sub,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "green";
  sub?: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-xl border p-4 ${
        tone === "green"
          ? "border-emerald-100 bg-emerald-50/80"
          : "border-border-subtle bg-white"
      }`}
    >
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-text-muted">
        {label}
      </p>
      <p className="mt-2 font-landing-display text-xl font-bold text-text-primary">
        {value}
      </p>
      {hint && <p className="text-xs text-text-muted">{hint}</p>}
      {sub}
    </div>
  );
}

function EmptySaves() {
  return (
    <div className="mt-4 flex items-start gap-3 rounded-2xl border border-dashed border-border-subtle bg-slate-50/80 px-4 py-4">
      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-emerald-300 text-[10px] text-emerald-700">
        ○
      </span>
      <p className="text-sm text-text-secondary">
        Your atlas is waiting to be filled — save places, cultures, and
        discoveries as you explore Nigeria.{" "}
        <Link href="/people" className="font-semibold text-primary hover:underline">
          Start exploring
        </Link>
      </p>
    </div>
  );
}

function NigeriaWatermark() {
  return (
    <svg viewBox={NIGERIA_VIEW_BOX} className="h-full w-full" aria-hidden>
      {NIGERIA_STATE_PATHS.map((p) => (
        <path key={p.key} d={p.d} fill="#008751" />
      ))}
    </svg>
  );
}

function ShortLinksHeader({ count }: { count: number }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
        Shared views
      </p>
      <div className="mt-1 flex items-center justify-between gap-2">
        <h2 className="font-landing-display text-headline-sm font-bold text-text-primary">
          Short links
        </h2>
        <span className="text-xs font-semibold text-text-muted">
          {count} active
        </span>
      </div>
    </div>
  );
}