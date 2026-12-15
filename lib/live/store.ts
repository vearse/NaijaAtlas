import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { databaseDialect } from "@/lib/env/database";
import { tallyBy, tallyWards, type LiveEntryRow } from "./aggregate";
import type { LiveEntryKind } from "./parseResult";
import { addVotes, EMPTY_VOTES, leaderOf, totalVotes, type VoteTriple } from "./score";
import { lgasInState, listLiveStates, wardsInState } from "./directory";

export type StoredLiveEntry = LiveEntryRow & { id: string };

let ensurePromise: Promise<void> | null = null;

function asRows(result: unknown): Record<string, unknown>[] {
  if (Array.isArray(result)) {
    if (result.length === 2 && Array.isArray(result[0])) {
      return result[0] as Record<string, unknown>[];
    }
    return result as Record<string, unknown>[];
  }
  if (result && typeof result === "object" && "rows" in result) {
    const rows = (result as { rows: unknown }).rows;
    if (Array.isArray(rows)) return rows as Record<string, unknown>[];
  }
  return [];
}

function num(value: unknown): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

async function ensureLiveTable(): Promise<void> {
  if (!ensurePromise) {
    ensurePromise = createLiveTable().catch((error) => {
      ensurePromise = null;
      throw error;
    });
  }
  await ensurePromise;
}

async function createLiveTable(): Promise<void> {
  const db = getDb();
  if (databaseDialect() === "mysql") {
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS live_presidential_entries (
        id varchar(40) NOT NULL PRIMARY KEY,
        state_id varchar(16) NOT NULL,
        lga_id varchar(80) NOT NULL,
        ward_name varchar(180) NOT NULL,
        kind varchar(8) NOT NULL,
        unit_label varchar(240) NOT NULL DEFAULT '',
        apc int NOT NULL,
        ndc int NOT NULL,
        adc int NOT NULL,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY live_pres_slot (lga_id, ward_name, kind, unit_label)
      )
    `));
    return;
  }
  await db.execute(sql.raw(`
    CREATE TABLE IF NOT EXISTS live_presidential_entries (
      id text PRIMARY KEY,
      state_id text NOT NULL,
      lga_id text NOT NULL,
      ward_name text NOT NULL,
      kind text NOT NULL,
      unit_label text NOT NULL DEFAULT '',
      apc integer NOT NULL,
      ndc integer NOT NULL,
      adc integer NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `));
  await db.execute(sql.raw(`
    CREATE UNIQUE INDEX IF NOT EXISTS live_pres_slot
    ON live_presidential_entries (lga_id, ward_name, kind, unit_label)
  `));
}

function mapRow(row: Record<string, unknown>): StoredLiveEntry {
  const kind = text(row.kind) === "unit" ? "unit" : "ward";
  return {
    id: text(row.id),
    stateId: text(row.state_id),
    lgaId: text(row.lga_id),
    wardName: text(row.ward_name),
    kind,
    unitLabel: text(row.unit_label),
    apc: num(row.apc),
    ndc: num(row.ndc),
    adc: num(row.adc),
  };
}

export async function listLiveEntries(): Promise<StoredLiveEntry[]> {
  await ensureLiveTable();
  const db = getDb();
  const result = await db.execute(sql`
    SELECT id, state_id, lga_id, ward_name, kind, unit_label, apc, ndc, adc
    FROM live_presidential_entries
  `);
  return asRows(result).map(mapRow);
}

export async function listWardEntries(
  lgaId: string,
  wardName: string
): Promise<StoredLiveEntry[]> {
  await ensureLiveTable();
  const db = getDb();
  const result = await db.execute(sql`
    SELECT id, state_id, lga_id, ward_name, kind, unit_label, apc, ndc, adc
    FROM live_presidential_entries
    WHERE lga_id = ${lgaId} AND ward_name = ${wardName}
    ORDER BY kind, unit_label
  `);
  return asRows(result).map(mapRow);
}

export async function saveLiveEntry(input: {
  id: string;
  stateId: string;
  lgaId: string;
  wardName: string;
  kind: LiveEntryKind;
  unitLabel: string;
  votes: VoteTriple;
}): Promise<void> {
  await ensureLiveTable();
  const db = getDb();
  const existing = await db.execute(sql`
    SELECT id FROM live_presidential_entries
    WHERE lga_id = ${input.lgaId}
      AND ward_name = ${input.wardName}
      AND kind = ${input.kind}
      AND unit_label = ${input.unitLabel}
    LIMIT 1
  `);
  const current = asRows(existing)[0];
  if (current) {
    await db.execute(sql`
      UPDATE live_presidential_entries
      SET apc = ${input.votes.apc},
          ndc = ${input.votes.ndc},
          adc = ${input.votes.adc},
          state_id = ${input.stateId},
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ${text(current.id)}
    `);
    return;
  }
  await db.execute(sql`
    INSERT INTO live_presidential_entries
      (id, state_id, lga_id, ward_name, kind, unit_label, apc, ndc, adc)
    VALUES (
      ${input.id},
      ${input.stateId},
      ${input.lgaId},
      ${input.wardName},
      ${input.kind},
      ${input.unitLabel},
      ${input.votes.apc},
      ${input.votes.ndc},
      ${input.votes.adc}
    )
  `);
}

export type PublicArea = VoteTriple & {
  id: string;
  name: string;
  leader: ReturnType<typeof leaderOf>;
  wardsUploaded?: number;
  wardsTotal?: number;
};

function withLeader(id: string, name: string, votes: VoteTriple): PublicArea {
  return { id, name, ...votes, leader: leaderOf(votes) };
}

function uploadedWardsByState(rows: StoredLiveEntry[]): Map<string, number> {
  const seen = new Set<string>();
  const counts = new Map<string, number>();
  for (const row of rows) {
    const key = `${row.stateId}\0${row.lgaId}\0${row.wardName}`;
    if (seen.has(key)) continue;
    seen.add(key);
    counts.set(row.stateId, (counts.get(row.stateId) ?? 0) + 1);
  }
  return counts;
}

export async function publicLiveSnapshot(stateId?: string | null) {
  const rows = await listLiveEntries();
  const uploaded = uploadedWardsByState(rows);
  const wards = [...tallyWards(rows).values()];
  const byState = tallyBy(wards, (row) => row.stateId);
  const byLga = tallyBy(wards, (row) => row.lgaId);

  const national = wards.reduce<VoteTriple>((sum, ward) => addVotes(sum, ward), EMPTY_VOTES);
  const states = listLiveStates()
    .map((state) => ({
      ...withLeader(state.id, state.name, byState.get(state.id) ?? EMPTY_VOTES),
      wardsUploaded: uploaded.get(state.id) ?? 0,
      wardsTotal: wardsInState(state.id),
    }))
    .sort((a, b) => totalVotes(b) - totalVotes(a) || a.name.localeCompare(b.name));

  let lgas: PublicArea[] | null = null;
  if (stateId) {
    lgas = lgasInState(stateId).map((lga) =>
      withLeader(lga.id, lga.name, byLga.get(lga.id) ?? EMPTY_VOTES)
    );
  }

  return {
    national: { ...national, leader: leaderOf(national) },
    states,
    lgas,
  };
}
