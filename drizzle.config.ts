import { defineConfig } from "drizzle-kit";
import { loadProjectEnv } from "./lib/env/loadDotenv";
import { databaseDialect, requireDatabaseUrl } from "./lib/env/database";

loadProjectEnv();

const dialect = databaseDialect();
const url = requireDatabaseUrl();

export default defineConfig({
  schema:
    dialect === "mysql"
      ? "./lib/db/schema.mysql.ts"
      : "./lib/db/schema.pg.ts",
  out: "./drizzle",
  dialect: dialect === "mysql" ? "mysql" : "postgresql",
  dbCredentials: { url },
  // Netlify sets CI. Asking for confirmation there hangs the build.
  strict: process.env.CI !== "true",
  verbose: true,
});