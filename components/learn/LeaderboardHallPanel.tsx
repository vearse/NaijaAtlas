"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { NIGERIA_STATE_PATHS, NIGERIA_VIEW_BOX } from "@/data/geo/hubThumbs";

type HallRow = {
  rank: number;
  userId: string;
  preferredName: string;
  country: string | null;
  totalPoints: number;
  accuracy: number;
  gamesPlayed: number;
};

type HallBoard = {
  period: "day" | "week" | "month" | "all";
  top: HallRow[];
  viewer: HallRow | null;
  pointsToNext: number | null;
  totalPlayers: number;
};

const PERIODS = [
  { id: "day" as const, label: "Daily" },
  { id: "week" as const, label: "Weekly" },
  { id: "month" as const, label: "Monthly" },
  { id: "all" as const, label: "All time" },
];

const CHALLENGES = [
  {
    eyebrow: "Geography",
    xp: "+ geography XP",
    title: "States & capitals",
    href: "/learn/play?mode=capitals",
  },
  {
    eyebrow: "History",
    xp: "+ history XP",
    title: "Nigerian history",
    href: "/learn/play?mode=history",
  },
  {
    eyebrow: "Politics",
    xp: "+ politics XP",
    title: "Elections challenge",
    href: "/learn/play?mode=politics",
  },
  {
    eyebrow: "Civic",
    xp: "+ civic XP",
    title: "Civic knowledge",
    href: "/learn/play?mode=civic",
  },
];

function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "NA";
}

export default function LeaderboardHallPanel({
  limit = 20,
  reloadKey = 0,
  showChallenges = true,
  compact = false,
  hideFullLink = false,
}: {
  limit?: number;
  reloadKey?: number;
  showChallenges?: boolean;
  compact?: boolean;
  hideFullLink?: boolean;
}) {
  const [period, setPeriod] = useState<HallBoard["period"]>("all");
  const [board, setBoard] = useState<HallBoard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [visible, setVisible] = useState(10);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/learn/leaderboard?period=${period}&limit=${limit}`
      );
      const data = (await res.json()) as HallBoard & { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Leaderboard unavailable.");
        return;
      }
      setError(null);
      setBoard(data);
    } catch {
      setError("Leaderboard unavailable.");
    }
  }, [period, limit]);

  useEffect(() => {
    setVisible(10);
    void load();
  }, [load, reloadKey]);

  const share = async () => {
    const url = `${window.location.origin}/learn/leaderboard?period=${period}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const rows = board?.top ?? [];
  const podium = [rows[1], rows[0], rows[2]];
  const table = rows.slice(0, visible);
  const empty = board && board.totalPlayers === 0;
  const viewer = board?.viewer ?? null;
  const gap = board?.pointsToNext;
  const progress =
    viewer && gap != null
      ? gap === 0
        ? 100
        : Math.min(96, Math.round((viewer.totalPoints / (viewer.totalPoints + gap)) * 100))
      : 0;

  return (
    <div className="space-y-8">
      {compact ? (
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-container">
              Learn & compete
            </p>
            <h2 className="mt-2 font-landing-display text-headline-lg font-bold text-text-primary">
              Hall of Fame
            </h2>
          </div>
          {!hideFullLink && (
            <Link href="/learn/leaderboard" className="text-sm font-semibold text-primary hover:underline">
              View full Hall of Fame
            </Link>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-container">
              Learn & compete
            </p>
            <h2 className="mt-2 font-landing-display text-headline-xl font-bold text-text-primary">
              Hall of Fame
            </h2>
            <p className="mt-2 max-w-xl text-sm text-text-secondary">
              See where you stand. Every finished game adds points — correct
              answers times the level you played — and climbs this board.
            </p>
            {!hideFullLink && (
              <Link
                href="/learn/leaderboard"
                className="mt-3 inline-flex text-sm font-semibold text-primary hover:underline"
              >
                View full Hall of Fame
              </Link>
            )}
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-border-subtle bg-white p-3 shadow-sm">
            <svg viewBox={NIGERIA_VIEW_BOX} className="h-16 w-16" aria-hidden>
              {NIGERIA_STATE_PATHS.map((path) => (
                <path key={path.key} d={path.d} fill="#008751" />
              ))}
            </svg>
            <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
              36 states + FCT
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {PERIODS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPeriod(item.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                period === item.id
                  ? "bg-primary-container text-white"
                  : "bg-white text-text-secondary ring-1 ring-border-subtle hover:text-primary"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => void share()}
          className="text-xs font-semibold text-text-secondary hover:text-primary"
        >
          {copied ? "Link copied" : "Share standings"}
        </button>
      </div>

      {!board && !error && (
        <p className="text-sm text-text-muted">Loading standings…</p>
      )}

      {error && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </p>
      )}

      {!error && empty && (
        <div className="rounded-2xl border border-dashed border-border-subtle bg-white px-6 py-12 text-center">
          <p className="font-landing-display text-lg font-bold text-text-primary">
            The hall is still empty
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-text-secondary">
            Finish a signed-in Learn game and your name lands here within a few
            seconds.
          </p>
          <Link
            href="/learn/play?mode=daily&autostart=1"
            className="mt-5 inline-flex rounded-xl bg-primary-container px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#006d40]"
          >
            Play to climb
          </Link>
        </div>
      )}

      {!error && !empty && rows.length > 0 && (
        <div className="grid items-end gap-4 md:grid-cols-3">
          {podium.map((row, index) => {
            const place = index === 1 ? 1 : index === 0 ? 2 : 3;
            if (!row) {
              return <div key={place} className="hidden md:block" />;
            }
            const champion = place === 1;
            return (
              <article
                key={row.userId}
                className={`rounded-2xl border bg-white p-5 text-center shadow-sm ${
                  champion
                    ? "border-amber-300 ring-1 ring-amber-200 md:-translate-y-3"
                    : "border-border-subtle"
                }`}
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
                  {place === 1 ? "Champion" : place === 2 ? "2nd place" : "3rd place"}
                </p>
                <div
                  className={`mx-auto mt-3 flex h-16 w-16 items-center justify-center rounded-full text-sm font-bold ${
                    champion
                      ? "bg-amber-100 text-amber-900"
                      : "bg-emerald-50 text-emerald-900"
                  }`}
                >
                  {initials(row.preferredName)}
                </div>
                <h3 className="mt-3 font-landing-display text-lg font-bold text-text-primary">
                  {row.preferredName}
                </h3>
                {row.country && (
                  <p className="text-xs text-text-muted">{row.country}</p>
                )}
                <p className="mt-1 text-xs text-text-secondary">
                  {row.gamesPlayed} {row.gamesPlayed === 1 ? "game" : "games"}
                </p>
                <p className="mt-3 font-landing-display text-2xl font-bold text-amber-700">
                  {row.totalPoints.toLocaleString("en-NG")} XP
                </p>
              </article>
            );
          })}
        </div>
      )}

      {viewer && (
        <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 sm:flex-row sm:items-center">
          <p className="text-sm font-semibold text-emerald-950">
            #{viewer.rank} {viewer.preferredName} ·{" "}
            {viewer.totalPoints.toLocaleString("en-NG")} XP
          </p>
          <p className="flex-1 text-sm text-emerald-900">
            {gap === 0
              ? "You lead this board."
              : gap != null
                ? `${gap.toLocaleString("en-NG")} XP from the next rank.`
                : "Your rank on this board."}
          </p>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white sm:w-28">
            <div
              className="h-full rounded-full bg-primary-container"
              style={{ width: `${progress}%` }}
            />
          </div>
          <Link
            href="/learn/play?mode=daily&autostart=1"
            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-primary-container px-3 py-2 text-xs font-semibold text-white hover:bg-[#006d40]"
          >
            Play to climb
          </Link>
        </div>
      )}

      {!error && !empty && (
        <section className="overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-sm">
          <div className="flex items-end justify-between gap-3 px-4 py-4 md:px-6">
            <div>
              <h3 className="font-landing-display text-lg font-bold text-text-primary">
                Full leaderboard rankings
              </h3>
              <p className="text-xs text-text-muted">
                {board?.totalPlayers ?? 0} players in this period
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-[11px] uppercase tracking-wide text-text-muted">
                <tr>
                  <th className="px-4 py-2 font-semibold md:px-6">Rank</th>
                  <th className="px-4 py-2 font-semibold">Player</th>
                  <th className="px-4 py-2 font-semibold">XP / points</th>
                  <th className="px-4 py-2 font-semibold">Games</th>
                  <th className="px-4 py-2 font-semibold md:px-6">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {table.map((row) => (
                  <tr
                    key={row.userId}
                    className={viewer?.userId === row.userId ? "bg-emerald-50" : undefined}
                  >
                    <td className="px-4 py-3 font-semibold tabular-nums md:px-6">
                      #{row.rank}
                    </td>
                    <td className="px-4 py-3">
                      <span className="mr-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold">
                        {initials(row.preferredName)}
                      </span>
                      <span className="font-semibold text-text-primary">
                        {row.preferredName}
                      </span>
                      {row.country && (
                        <span className="ml-2 text-xs text-text-muted">
                          {row.country}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums">
                      {row.totalPoints.toLocaleString("en-NG")} XP
                    </td>
                    <td className="px-4 py-3 tabular-nums">{row.gamesPlayed}</td>
                    <td className="px-4 py-3 tabular-nums md:px-6">
                      {row.accuracy}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {visible < rows.length && (
            <div className="border-t border-border-subtle px-4 py-3 text-center">
              <button
                type="button"
                onClick={() => setVisible((n) => n + 10)}
                className="text-sm font-semibold text-primary hover:underline"
              >
                Load more rankings
              </button>
            </div>
          )}
        </section>
      )}

      {showChallenges && (
        <section>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary-container">
                Active challenges
              </p>
              <h3 className="mt-1 font-landing-display text-headline-sm font-bold text-text-primary">
                Compete. Learn. Rise.
              </h3>
            </div>
            <p className="max-w-xs text-xs text-text-muted">
              Finish a quiz to add points and move on the board.
            </p>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {CHALLENGES.map((challenge) => (
              <article
                key={challenge.href}
                className="flex flex-col rounded-2xl border border-border-subtle bg-white p-4 shadow-sm"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
                  {challenge.eyebrow}
                </p>
                <h4 className="mt-2 font-semibold text-text-primary">
                  {challenge.title}
                </h4>
                <p className="mt-1 text-xs text-emerald-800">{challenge.xp}</p>
                <Link
                  href={challenge.href}
                  className="mt-4 inline-flex h-9 items-center justify-center rounded-lg bg-primary-container text-xs font-semibold text-white hover:bg-[#006d40]"
                >
                  Play now
                </Link>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
