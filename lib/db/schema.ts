/**
 * Active Drizzle schema — mirrors Postgres in prod, MySQL locally when
 * `DB_DIALECT=mysql` or a `mysql://` DATABASE_URL is set.
 *
 * Table exports are typed as Postgres for TypeScript; MySQL uses the same names at runtime.
 */
import { databaseDialect } from "@/lib/env/database";
import * as mysqlSchema from "./schema.mysql";
import * as pgSchema from "./schema.pg";

const active = databaseDialect() === "mysql" ? mysqlSchema : pgSchema;

export const SAVE_KINDS = active.SAVE_KINDS;
export type SaveKind = pgSchema.SaveKind;

export const user = active.user as typeof pgSchema.user;
export const session = active.session as typeof pgSchema.session;
export const account = active.account as typeof pgSchema.account;
export const verification = active.verification as typeof pgSchema.verification;
export const saves = active.saves as typeof pgSchema.saves;
export const shortLinks = active.shortLinks as typeof pgSchema.shortLinks;
export const learnRuns = active.learnRuns as typeof pgSchema.learnRuns;
export const projects = active.projects as typeof pgSchema.projects;
export const PROJECT_TYPES = active.PROJECT_TYPES;
export type ProjectType = pgSchema.ProjectType;

export const userRelations = active.userRelations;
export const sessionRelations = active.sessionRelations;
export const accountRelations = active.accountRelations;
export const savesRelations = active.savesRelations;
export const shortLinksRelations = active.shortLinksRelations;
export const learnRunsRelations = active.learnRunsRelations;

export const projectsRelations = active.projectsRelations;