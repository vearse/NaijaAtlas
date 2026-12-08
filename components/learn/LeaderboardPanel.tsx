"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Row = {
  preferredName: string;
  modeId: string;
  modeTitle: string;
  modeEmoji: string;
  category: string;
  difficulty: "easy" | "standard" | "hard";
  difficultyLabel: string;
  pct: number;
  score: number;
  correct: number;
  total: number;
};

type Board = { dayKey: string; rows: Row[] };

const CHIPS = [
  { id: "all", label: "All groups" },
  { id: "geography", label: "Geography" },
  { id: "map", label: "Map hunts" },
  { id: "history", label: "History and Civic" },
  { id: "politics", label: "Politics & elections" },
  { id: "arcade", label: "Arcade & daily" },
] as const;

export default function LeaderboardPanel({
  limit = 50,
  showLink = true,
  /** Pre-select a game group (after a quiz). */
  category,
  reloadKey = 0,
}: {
  limit?: number;
  showLink?: boolean;
  category?: string;
  reloadKey?: number;
  /** @deprecated cards removed — ignored */
  preview?: boolean;
  compact?: boolean;
}) {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chip, setChip] = useState<string>(category ?? "all");

  useEffect(() => {
    if (category) setChip(category);
  }, [category]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/learn/leaderboard?limit=${limit}`);
        const data = (await res.json()) as Board & { error?: string };
        if (!res.ok) {
          if (!cancelled) setError(data.error ?? "Leaderboard unavailable.");
          return;
        }
        if (!cancelled) {
          setError(null);
          setBoard(data);
        }
      } catch {
        if (!cancelled) setError("Leaderboard unavailable.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [limit, reloadKey]);

  const rows = useMemo(() => {
    const all = board?.rows ?? [];
    return chip === "all" ? all : all.filter((r) => r.category === chip);
  }, [board, chip]);

  return (
    <section className="overflow-hidden rounded-2xl border border-border-subtle bg-surface-card shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border-subtle px-4 py-4 md:px-6">
        <div>
          <h2 className="font-landing-display text-headline-sm font-bold text-text-primary">
            Leaderboard
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            {board ? `Today · ${board.dayKey}` : "Today’s scores"}
            {" · "}
            Hard scores sit in the same table.
          </p>
        </div>
        {showLink && (
          <Link
            href="/learn/leaderboard"
            className="text-sm font-semibold text-primary hover:underline"
          >
            Full board →
          </Link>
        )}
      </div>

      <div className="flex flex-wrap gap-2 px-4 py-3 md:px-6">
        {CHIPS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setChip(c.id)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
              chip === c.id
                ? "border-primary-container bg-primary-container text-white"
                : "border-border-subtle bg-white text-text-secondary hover:border-primary-container/40 hover:text-primary"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {error && (
        <p className="px-4 pb-4 text-sm text-rose-700 md:px-6">{error}</p>
      )}
      {!error && !board && (
        <p className="px-4 pb-4 text-sm text-text-muted md:px-6">Loading…</p>
      )}

      {board && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-text-muted">
              <tr>
                <th className="px-4 py-2.5 md:px-6">#</th>
                <th className="px-3 py-2.5">Player</th>
                <th className="px-3 py-2.5">Game</th>
                <th className="px-3 py-2.5">Difficulty</th>
                <th className="px-3 py-2.5 text-right">Score</th>
                <th className="px-4 py-2.5 text-right md:px-6">Correct</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-text-muted md:px-6"
                  >
                    No scores in this group yet.{" "}
                    <Link
                      href="/learn/play?mode=classic&diff=hard"
                      className="font-semibold text-primary"
                    >
                      Play Hard
                    </Link>
                  </td>
                </tr>
              ) : (
                rows.map((row, i) => (
                  <tr
                    key={`${row.preferredName}-${row.modeId}-${row.difficulty}-${i}`}
                    className="border-t border-slate-100"
                  >
                    <td className="px-4 py-3 font-semibold text-text-muted md:px-6">
                      {i + 1}
                    </td>
                    <td className="px-3 py-3 font-semibold text-text-primary">
                      {row.preferredName}
                    </td>
                    <td className="px-3 py-3 text-text-secondary">
                      <span className="mr-1" aria-hidden>
                        {row.modeEmoji}
                      </span>
                      {row.modeTitle}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          row.difficulty === "hard"
                            ? "bg-amber-100 text-amber-900"
                            : row.difficulty === "easy"
                              ? "bg-slate-100 text-slate-600"
                              : "bg-emerald-50 text-emerald-800"
                        }`}
                      >
                        {row.difficultyLabel}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-bold tabular-nums text-text-primary">
                      {row.score.toLocaleString("en-NG")}
                      <span className="ml-1 text-[11px] font-medium text-text-muted">
                        {row.pct}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-text-secondary md:px-6">
                      {row.correct}/{row.total}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
