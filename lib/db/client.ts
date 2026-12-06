import { drizzle as drizzleMysql } from "drizzle-orm/mysql2";
import { drizzle as drizzlePg } from "drizzle-orm/postgres-js";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import mysql from "mysql2/promise";
import postgres from "postgres";
import {
  databaseDialect,
  databaseSsl,
  requireDatabaseUrl,
} from "@/lib/env/database";
import * as mysqlSchema from "./schema.mysql";
import * as pgSchema from "./schema.pg";

/** Typed against Postgres schema; MySQL driver is API-compatible for our queries. */
export type AppDatabase = PostgresJsDatabase<typeof pgSchema>;

const globalForDb = globalThis as unknown as {
  __naijaPg?: ReturnType<typeof postgres>;
  __naijaMysql?: mysql.Pool;
  __naijaDb?: AppDatabase;
};

function createClient(): AppDatabase {
  const url = requireDatabaseUrl();
  const dialect = databaseDialect();

  if (dialect === "mysql") {
    const pool =
      globalForDb.__naijaMysql ??
      mysql.createPool({
        uri: url,
        connectionLimit: 4,
        waitForConnections: true,
      });
    globalForDb.__naijaMysql = pool;
    return drizzleMysql(pool, {
      schema: mysqlSchema,
      mode: "default",
    }) as unknown as AppDatabase;
  }

  const ssl = databaseSsl();
  const pgClient =
    globalForDb.__naijaPg ??
    postgres(url, {
      max: 1,
      idle_timeout: 20,
      connect_timeout: 15,
      prepare: false,
      ...(ssl !== undefined ? { ssl } : {}),
    });
  globalForDb.__naijaPg = pgClient;
  return drizzlePg(pgClient, { schema: pgSchema });
}

export function getDb(): AppDatabase {
  if (!globalForDb.__naijaDb) {
    globalForDb.__naijaDb = createClient();
  }
  return globalForDb.__naijaDb;
}

export type Db = AppDatabase;