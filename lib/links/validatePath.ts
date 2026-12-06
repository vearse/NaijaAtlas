/**
 * Only allow relative atlas map/share paths for short links.
 * Rejects protocol-relative URLs, absolute URLs, and unknown prefixes.
 */
const ALLOWED_PREFIXES = [
  "/civic",
  "/places",
  "/explore",
  "/economy",
  "/data",
  "/people",
  "/travel",
  "/land",
  "/learn",
  "/p",
] as const;

const MAX_PATH_LEN = 4_000;

export function sanitizeSharePath(raw: string): string | null {
  if (typeof raw !== "string") return null;
  let value = raw.trim();
  if (!value || value.length > MAX_PATH_LEN) return null;

  // Accept full same-origin URLs and reduce to path+search+hash.
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      value = `${url.pathname}${url.search}${url.hash}`;
    } catch {
      return null;
    }
  }

  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value.includes("\\") || /[\u0000-\u001F\u007F]/.test(value)) return null;

  const pathOnly = value.split(/[?#]/, 1)[0] ?? value;
  const ok = ALLOWED_PREFIXES.some(
    (prefix) => pathOnly === prefix || pathOnly.startsWith(`${prefix}/`)
  );
  if (!ok) return null;

  return value;
}
