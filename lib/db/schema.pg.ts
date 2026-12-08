import { relations, sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { SAVE_KINDS, type SaveKind } from "./schema.shared";

export { SAVE_KINDS, type SaveKind };

/** Better Auth user — `name` is full name; `preferredName` is public display name. */
export const user = pgTable(
  "user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    preferredName: text("preferred_name").notNull(),
    country: text("country"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("user_preferred_name_lower_uidx").on(
      sql`lower(${t.preferredName})`
    ),
  ]
);

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_id_idx").on(t.userId)]
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)]
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)]
);

export const saves = pgTable(
  "saves",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: text("kind").$type<SaveKind>().notNull(),
    entityId: text("entity_id").notNull(),
    title: text("title").notNull(),
    href: text("href"),
    details: jsonb("details").$type<Record<string, unknown>>().default({}),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("saves_user_kind_entity_uidx").on(t.userId, t.kind, t.entityId),
    index("saves_user_id_idx").on(t.userId),
  ]
);

export const shortLinks = pgTable(
  "short_links",
  {
    id: text("id").primaryKey(),
    code: text("code").notNull().unique(),
    path: text("path").notNull(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    label: text("label"),
    clicks: integer("clicks").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("short_links_user_id_idx").on(t.userId),
    index("short_links_path_idx").on(t.path),
  ]
);

export const learnRuns = pgTable(
  "learn_runs",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    modeId: text("mode_id").notNull(),
    difficulty: text("difficulty").notNull().default("standard"),
    boardTier: text("board_tier").notNull().default("classic"),
    dayKey: text("day_key").notNull(),
    timeMs: integer("time_ms").notNull().default(0),
    correct: integer("correct").notNull(),
    total: integer("total").notNull(),
    score: integer("score").notNull(),
    pct: integer("pct").notNull(),
    xp: integer("xp").notNull(),
    bestStreak: integer("best_streak").notNull().default(0),
    answers: jsonb("answers")
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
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

export const projects = pgTable(
  "projects",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    type: text("type").$type<ProjectType>().notNull(),
    state: jsonb("state").$type<Record<string, unknown>>().notNull().default({}),
    visibility: text("visibility").notNull().default("private"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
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