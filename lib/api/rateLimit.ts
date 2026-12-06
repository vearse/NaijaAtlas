const buckets = new Map<string, { count: number; resetAt: number }>();

/** Simple in-memory rate limit per key (per server instance). */
export function rateLimit(
  key: string,
  max: number,
  windowMs: number
): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  const row = buckets.get(key);
  if (!row || now >= row.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }
  if (row.count >= max) {
    return {
      ok: false,
      retryAfterSec: Math.max(1, Math.ceil((row.resetAt - now) / 1000)),
    };
  }
  row.count++;
  return { ok: true };
}