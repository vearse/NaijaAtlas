import { config } from "dotenv";
import { resolve } from "path";

/** Load .env then .env.local — mirrors Next.js order for drizzle-kit CLI. */
export function loadProjectEnv() {
  config({ path: resolve(process.cwd(), ".env") });
  config({ path: resolve(process.cwd(), ".env.local"), override: true });
}