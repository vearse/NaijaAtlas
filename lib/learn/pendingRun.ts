const KEY = "naijaatlas_pending_learn_run";

export type PendingLearnRun = {
  modeId: string;
  difficulty: "easy" | "standard" | "hard";
  picks: { key: string; pickedId: string | null }[];
  timeMs: number;
  bestStreak: number;
  savedAt: number;
};

export function savePendingRun(run: PendingLearnRun) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(run));
}

export function readPendingRun(): PendingLearnRun | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PendingLearnRun;
  } catch {
    return null;
  }
}

export function clearPendingRun() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY);
}

export async function claimPendingRun(): Promise<boolean> {
  const pending = readPendingRun();
  if (!pending) return false;
  const res = await fetch("/api/learn/runs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      modeId: pending.modeId,
      difficulty: pending.difficulty,
      picks: pending.picks,
      timeMs: pending.timeMs,
      bestStreak: pending.bestStreak,
    }),
  });
  if (res.ok) {
    clearPendingRun();
    return true;
  }
  return false;
}