export type LeaderboardPeriod = "all" | "month" | "week" | "day";

export function periodStart(period: LeaderboardPeriod, now = new Date()): Date | null {
  if (period === "all") return null;
  const d = new Date(now);
  if (period === "day") {
    d.setUTCHours(0, 0, 0, 0);
    return d;
  }
  if (period === "month") {
    d.setUTCDate(1);
    d.setUTCHours(0, 0, 0, 0);
    return d;
  }
  const day = d.getUTCDay();
  const diff = day === 0 ? 6 : day - 1;
  d.setUTCDate(d.getUTCDate() - diff);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}