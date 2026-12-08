import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { SQL } from "drizzle-orm";
import { jsonBind } from "./json";

const KEYS = ["DB_DIALECT", "DATABASE_URL", "NEXT_DATABASE_URL"] as const;
const saved = Object.fromEntries(KEYS.map((key) => [key, process.env[key]]));

afterEach(() => {
  for (const key of KEYS) {
    const value = saved[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("jsonBind", () => {
  it("casts JSON to jsonb on Postgres", () => {
    process.env.DB_DIALECT = "postgres";
    delete process.env.DATABASE_URL;
    delete process.env.NEXT_DATABASE_URL;
    const bound = jsonBind(["run_key", "classic:NG-LA"]);
    assert.ok(bound instanceof SQL);
  });

  it("passes the value through on MySQL", () => {
    process.env.DB_DIALECT = "mysql";
    const payload = ["run_key", "classic:NG-LA"];
    assert.equal(jsonBind(payload), payload);
  });
});
