import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  int,
  json,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";
import { SAVE_KINDS, type SaveKind } from "./schema.shared";

export { SAVE_KINDS, type SaveKind };

export const user = mysqlTable(
  "user",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    name: varchar("name", { length: 80 }).notNull(),
    email: varchar("email", { length: 255 }).notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    preferredName: varchar("preferred_name", { length: 40 }).notNull(),
    country: varchar("country", { length: 64 }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("user_preferred_name_uidx").on(t.preferredName)]
);

export const session = mysqlTable(
  "session",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: varchar("token", { length: 255 }).notNull().unique(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    ipAddress: varchar("ip_address", { length: 64 }),
    userAgent: text("user_agent"),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_id_idx").on(t.userId)]
);

export const account = mysqlTable(
  "account",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    accountId: varchar("account_id", { length: 255 }).notNull(),
    providerId: varchar("provider_id", { length: 64 }).notNull(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)]
);

export const verification = mysqlTable(
  "verification",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    identifier: varchar("identifier", { length: 255 }).notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)]
);

export const saves = mysqlTable(
  "saves",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: varchar("kind", { length: 24 }).$type<SaveKind>().notNull(),
    entityId: varchar("entity_id", { length: 120 }).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    href: varchar("href", { length: 500 }),
    details: json("details").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("saves_user_kind_entity_uidx").on(t.userId, t.kind, t.entityId),
    index("saves_user_id_idx").on(t.userId),
  ]
);

export const shortLinks = mysqlTable(
  "short_links",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    code: varchar("code", { length: 16 }).notNull().unique(),
    path: varchar("path", { length: 4000 }).notNull(),
    userId: varchar("user_id", { length: 36 }).references(() => user.id, {
      onDelete: "set null",
    }),
    label: varchar("label", { length: 120 }),
    clicks: int("clicks").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("short_links_user_id_idx").on(t.userId),
    // Full `path` is up to 4000 chars — no btree index on MySQL (utf8mb4 key length limit).
    // Lookups use unique `code`; dedup by path is per-user in application code.
  ]
);

export const learnRuns = mysqlTable(
  "learn_runs",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    modeId: varchar("mode_id", { length: 40 }).notNull(),
    difficulty: varchar("difficulty", { length: 16 }).notNull().default("standard"),
    boardTier: varchar("board_tier", { length: 16 }).notNull().default("classic"),
    dayKey: varchar("day_key", { length: 10 }).notNull(),
    timeMs: int("time_ms").notNull().default(0),
    correct: int("correct").notNull(),
    total: int("total").notNull(),
    score: int("score").notNull(),
    pct: int("pct").notNull(),
    xp: int("xp").notNull(),
    bestStreak: int("best_streak").notNull().default(0),
    answers: json("answers").$type<string[]>().notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("learn_runs_board_created_idx").on(t.boardTier, t.createdAt),
    index("learn_runs_user_board_idx").on(t.userId, t.boardTier),
    index("learn_runs_user_id_idx").on(t.userId),
  ]
);

export const PROJECT_TYPES = [
  "speculation",
  "election_map",
  "compare",
  "quiz_result",
  "atlas_view",
  "other",
] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];

export const projects = mysqlTable(
  "projects",
  {
    id: varchar("id", { length: 40 }).primaryKey(),
    userId: varchar("user_id", { length: 36 })
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 160 }).notNull(),
    type: varchar("type", { length: 32 }).$type<ProjectType>().notNull(),
    state: json("state").$type<Record<string, unknown>>().notNull(),
    visibility: varchar("visibility", { length: 16 }).notNull().default("private"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("projects_user_id_idx").on(t.userId)]
);

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  saves: many(saves),
  shortLinks: many(shortLinks),
  learnRuns: many(learnRuns),
  projects: many(projects),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, { fields: [session.userId], references: [user.id] }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, { fields: [account.userId], references: [user.id] }),
}));

export const savesRelations = relations(saves, ({ one }) => ({
  user: one(user, { fields: [saves.userId], references: [user.id] }),
}));

export const shortLinksRelations = relations(shortLinks, ({ one }) => ({
  user: one(user, { fields: [shortLinks.userId], references: [user.id] }),
}));

export const learnRunsRelations = relations(learnRuns, ({ one }) => ({
  user: one(user, { fields: [learnRuns.userId], references: [user.id] }),
}));

export const projectsRelations = relations(projects, ({ one }) => ({
  user: one(user, { fields: [projects.userId], references: [user.id] }),
}));