import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { databaseDialect, databaseSsl, databaseUrl } from "@/lib/env/database";

const KEYS = [
  "DB_DIALECT",
  "DB_HOST",
  "DB_PORT",
  "DB_USER",
  "DB_USERNAME",
  "DB_PASSWORD",
  "DB_NAME",
  "DB_DATABASE",
  "DATABASE_URL",
  "NEXT_DATABASE_URL",
  "DATABASE_SSL",
  "NEXT_DATABASE_SSL",
] as const;

const saved = Object.fromEntries(KEYS.map((key) => [key, process.env[key]]));

function clearEnv() {
  for (const key of KEYS) delete process.env[key];
}

afterEach(() => {
  for (const key of KEYS) {
    const value = saved[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("database env", () => {
  it("reads the Netlify NEXT_ names without recursing", () => {
    clearEnv();
    process.env.NEXT_DATABASE_URL = "postgres://user:pass@db.example:5432/postgres";
    process.env.NEXT_DATABASE_SSL = "true";
    assert.equal(databaseDialect(), "postgres");
    assert.equal(databaseUrl(), process.env.NEXT_DATABASE_URL);
    assert.equal(databaseSsl(), "require");
  });

  it("uses DATABASE_URL when only DB_DIALECT is set (Netlify)", () => {
    clearEnv();
    process.env.DB_DIALECT = "postgres";
    process.env.DATABASE_URL = "postgres://user:pass@37.27.45.69:60054/postgres";
    assert.equal(databaseDialect(), "postgres");
    assert.equal(databaseUrl(), process.env.DATABASE_URL);
  });

  it("lets local DB_* win over a stale DATABASE_URL", () => {
    clearEnv();
    process.env.DB_DIALECT = "mysql";
    process.env.DB_HOST = "127.0.0.1";
    process.env.DB_PORT = "8889";
    process.env.DB_USER = "root";
    process.env.DB_PASSWORD = "root";
    process.env.DB_NAME = "naija_atlas";
    process.env.DATABASE_URL = "postgres://stale.example/db";
    assert.equal(databaseDialect(), "mysql");
    assert.equal(databaseUrl(), "mysql://root:root@127.0.0.1:8889/naija_atlas");
    assert.equal(databaseSsl(), false);
  });
});
