import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/lib/db/client";
import * as schema from "@/lib/db/schema";
import {
  isValidPreferredName,
  resolvePreferredName,
} from "@/lib/auth/names";
import { containsProfanity } from "@/lib/auth/profanity";
import { databaseDialect } from "@/lib/env/database";
import { betterAuthBaseUrl, betterAuthSecret } from "@/lib/env/server";

function resolveAuthSecret(): string {
  const value = betterAuthSecret();
  if (value) return value;
  if (process.env.NODE_ENV !== "production") {
    return "dev-only-better-auth-secret-change-me";
  }
  throw new Error("BETTER_AUTH_SECRET is not set");
}

export const auth = betterAuth({
  appName: "NaijaAtlas",
  baseURL: betterAuthBaseUrl() ?? "http://localhost:3000",
  secret: resolveAuthSecret(),
  database: drizzleAdapter(getDb(), {
    provider: databaseDialect() === "mysql" ? "mysql" : "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    requireEmailVerification: false,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 14,
    updateAge: 60 * 60 * 24,
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 20,
  },
  user: {
    additionalFields: {
      preferredName: {
        type: "string",
        required: true,
        input: true,
      },
      country: {
        type: "string",
        required: false,
        input: true,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const fullName = typeof user.name === "string" ? user.name.trim() : "";
          if (fullName.length < 2 || fullName.length > 80) {
            throw new Error("Enter your full name (2–80 characters).");
          }
          const preferred = resolvePreferredName(
            fullName,
            typeof user.preferredName === "string" ? user.preferredName : null
          );
          if (!isValidPreferredName(preferred)) {
            throw new Error(
              "Preferred name can use letters, numbers, spaces, hyphens, and apostrophes."
            );
          }
          if (containsProfanity(preferred)) {
            throw new Error("Preferred name is not allowed on public leaderboards.");
          }
          return {
            data: {
              ...user,
              name: fullName,
              preferredName: preferred,
              email: String(user.email).trim().toLowerCase(),
            },
          };
        },
      },
    },
  },
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
