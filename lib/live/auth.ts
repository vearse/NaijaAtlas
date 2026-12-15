import { createHmac, timingSafeEqual } from "crypto";

export const LIVE_ADMIN_COOKIE = "live_admin";

export function liveAdminKey(): string | undefined {
  const key = process.env.LIVE_RESULTS_ADMIN_KEY?.trim();
  return key ? key : undefined;
}

export function liveAdminToken(key: string): string {
  return createHmac("sha256", key).update("naija-live-admin").digest("hex");
}

export function liveAdminCookieMatches(
  token: string | undefined,
  key: string
): boolean {
  if (!token) return false;
  const expected = liveAdminToken(key);
  const left = Buffer.from(token);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function readRequestCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get("cookie");
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === name) return decodeURIComponent(rest.join("="));
  }
  return undefined;
}

export function assertLiveAdmin(request: Request): string | null {
  const key = liveAdminKey();
  if (!key) return "Set LIVE_RESULTS_ADMIN_KEY in the server environment.";
  const token = readRequestCookie(request, LIVE_ADMIN_COOKIE);
  if (!liveAdminCookieMatches(token, key)) return "Enter the admin key to continue.";
  return null;
}

export function keysMatch(submitted: string, expected: string): boolean {
  const left = Buffer.from(submitted);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
