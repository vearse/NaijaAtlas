/**
 * Quick check before Netlify deploy: `npm run db:test`
 * Uses DATABASE_URL from .env / .env.local (or env vars when CI=true).
 */
import postgres from "postgres";
import { loadProjectEnv } from "@/lib/env/loadDotenv";
import { databaseSsl, databaseUrl, requireDatabaseUrl } from "@/lib/env/database";

loadProjectEnv();

const url = requireDatabaseUrl();
const ssl = databaseSsl();

async function main() {
  const redacted = url.replace(/:([^:@/]+)@/, ":***@");
  console.log("Connecting to", redacted, "ssl=", ssl ?? "default");

  const sql = postgres(url, {
    max: 1,
    connect_timeout: 15,
    prepare: false,
    ...(ssl !== undefined ? { ssl } : {}),
  });

  try {
    const [row] = await sql`
      SELECT current_user AS user, current_database() AS database
    `;
    console.log("OK — logged in as", row.user, "on", row.database);

    const tables = await sql`
      SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename
    `;
    console.log(
      "Public tables:",
      tables.length ? tables.map((t) => t.tablename).join(", ") : "(none)"
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("FAIL —", msg);
    if (msg.includes("password authentication failed")) {
      console.error(
        "Tip: In Coolify the root password often matches user `postgres`, not `naija_atlas`." +
          " Reset the app user password or use the public URL Coolify shows after enabling Public access."
      );
    }
    process.exitCode = 1;
  } finally {
    await sql.end({ timeout: 5 });
  }
}

void main();