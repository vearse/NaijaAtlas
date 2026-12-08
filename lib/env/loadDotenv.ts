import { config } from "dotenv";
import { resolve } from "path";

/** Load .env then .env.local for drizzle-kit CLI. Skips files on CI (Netlify env only). */
export function loadProjectEnv() {
  if (process.env.CI === "true") return;
  config({ path: resolve(process.cwd(), ".env") });
  config({ path: resolve(process.cwd(), ".env.local"), override: true });
}