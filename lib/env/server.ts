/**
 * Auth & misc server env. Database lives in `@/lib/env/database`.
 *
 * Only `NEXT_PUBLIC_*` is bundled to the browser.
 */

export {
  databaseDialect,
  databaseSsl,
  databaseUrl,
  requireDatabaseUrl,
} from "@/lib/env/database";

export function betterAuthSecret(): string | undefined {
  return (
    process.env.BETTER_AUTH_SECRET ??
    process.env.NEXT_BETTER_AUTH_SECRET
  );
}

export function betterAuthBaseUrl(): string | undefined {
  return (
    process.env.BETTER_AUTH_URL ??
    process.env.NEXT_BETTER_AUTH_URL ??
    process.env.NEXT_PUBLIC_SITE_URL
  );
}