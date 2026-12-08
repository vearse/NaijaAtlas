/**
 * Database config — server-only.
 *
 * Production (Netlify/Coolify): set `DATABASE_URL` (+ optional `DB_DIALECT=postgres`, `DATABASE_SSL=require`).
 * Local (e.g. MAMP): set `DB_DIALECT=mysql` and `DB_*` components, or a `mysql://` URL.
 *
 * Legacy `NEXT_*` names are still read as fallbacks.
 */

export type DbDialect = "mysql" | "postgres";

function read(name: string, legacy?: string): string | undefined {
  return process.env[name] ?? (legacy ? process.env[legacy] : undefined);
}

function directDatabaseUrl(): string | undefined {
  const direct = read("DATABASE_URL", "NEXT_DATABASE_URL");
  const trimmed = direct?.trim();
  return trimmed ? trimmed : undefined;
}

export function databaseDialect(): DbDialect {
  const explicit = read("DB_DIALECT");
  if (explicit === "mysql" || explicit === "postgres") return explicit;

  // Read the URL directly. Do not call databaseUrl() — that function calls
  // back into this one, and Netlify only sets NEXT_DATABASE_URL.
  const url = directDatabaseUrl();
  if (url?.startsWith("mysql://")) return "mysql";
  if (url?.startsWith("postgres://") || url?.startsWith("postgresql://")) {
    return "postgres";
  }

  if (read("DB_PORT") === "8889") return "mysql";
  return "postgres";
}

/** True when host/user/database parts are set — not for `DB_DIALECT` alone (breaks Netlify). */
function usesComponentConfig(): boolean {
  return Boolean(
    read("DB_HOST") ||
      read("DB_NAME") ||
      read("DB_DATABASE") ||
      read("DB_USER") ||
      read("DB_USERNAME") ||
      read("DB_PASSWORD")
  );
}

function buildFromComponents(dialect: DbDialect): string {
  const host = read("DB_HOST") ?? "127.0.0.1";
  const port = read("DB_PORT") ?? (dialect === "mysql" ? "3306" : "5432");
  const user = read("DB_USER") ?? read("DB_USERNAME") ?? "root";
  const password = read("DB_PASSWORD") ?? "";
  const database = read("DB_NAME") ?? read("DB_DATABASE") ?? "naija_atlas";
  const encUser = encodeURIComponent(user);
  const encPass = encodeURIComponent(password);
  if (dialect === "mysql") {
    return `mysql://${encUser}:${encPass}@${host}:${port}/${database}`;
  }
  return `postgresql://${encUser}:${encPass}@${host}:${port}/${database}`;
}

/** Full connection URL — `DB_*` in .env.local wins over stale `DATABASE_URL` in `.env`. */
export function databaseUrl(): string | undefined {
  const dialect = databaseDialect();

  if (usesComponentConfig()) {
    return buildFromComponents(dialect);
  }

  const direct = directDatabaseUrl();
  if (direct) return direct;

  return buildFromComponents(dialect);
}

export function requireDatabaseUrl(): string {
  const url = databaseUrl();
  if (!url) {
    throw new Error(
      "Set DATABASE_URL or DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME"
    );
  }
  return url;
}

export function databaseSsl(): "require" | false | undefined {
  const raw = read("DATABASE_SSL", "NEXT_DATABASE_SSL")?.toLowerCase();
  if (raw === "require" || raw === "true" || raw === "1") return "require";
  if (raw === "false" || raw === "0") return false;
  if (databaseDialect() === "mysql") return false;
  return undefined;
}