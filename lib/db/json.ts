import { sql, type SQL } from "drizzle-orm";
import { databaseDialect } from "@/lib/env/database";

/**
 * Bind a JSON value for insert/update.
 *
 * postgres.js sends JS arrays as PG arrays and JSON strings as `text`.
 * jsonb columns then fail with "expression is of type text" / "text[]".
 * MySQL json columns accept the value through drizzle's stringify.
 */
export function jsonBind<T>(value: T): T | SQL {
  if (databaseDialect() === "postgres") {
    return sql`${JSON.stringify(value)}::jsonb`;
  }
  return value;
}
