import { readFileSync } from "fs";
import path from "path";

export type LiveStateOption = { id: string; name: string };

export type LiveWardHit = {
  stateId: string;
  lgaId: string;
  lgaName: string;
  wardName: string;
};

type StateFileRow = { id: string; name: string };
type WardFileRow = {
  lgaName: string;
  ward: string;
  parentLgaId: string;
};
type LgaFileRow = { id: string; name: string; parentId: string };

let statesCache: LiveStateOption[] | null = null;
let wardsCache: WardFileRow[] | null = null;
let lgasCache: LgaFileRow[] | null = null;

function readJson<T>(relativePath: string): T {
  const file = path.join(process.cwd(), relativePath);
  return JSON.parse(readFileSync(file, "utf8")) as T;
}

export function listLiveStates(): LiveStateOption[] {
  if (!statesCache) {
    const rows = readJson<StateFileRow[]>("data/locations/states.json");
    statesCache = rows
      .map((row) => ({ id: row.id, name: row.name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  return statesCache;
}

export function stateName(stateId: string): string {
  return listLiveStates().find((state) => state.id === stateId)?.name ?? stateId;
}

let wardCountByState: Map<string, number> | null = null;

function ensureWards(): WardFileRow[] {
  if (!wardsCache) {
    wardsCache = readJson<WardFileRow[]>("data/locations/wards.json");
  }
  return wardsCache;
}

/** Wards on the register for one state. */
export function wardsInState(stateId: string): number {
  if (!wardCountByState) {
    const counts = new Map<string, number>();
    const states = listLiveStates();
    for (const ward of ensureWards()) {
      const state = states.find((row) => ward.parentLgaId.startsWith(`${row.id}-`));
      if (!state) continue;
      counts.set(state.id, (counts.get(state.id) ?? 0) + 1);
    }
    wardCountByState = counts;
  }
  return wardCountByState.get(stateId) ?? 0;
}

export function lgasInState(stateId: string): { id: string; name: string }[] {
  if (!lgasCache) {
    lgasCache = readJson<LgaFileRow[]>("data/locations/lgas.json");
  }
  return lgasCache
    .filter((lga) => lga.parentId === stateId)
    .map((lga) => ({ id: lga.id, name: lga.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function searchLiveWards(stateId: string, query: string, limit = 25): LiveWardHit[] {
  const needle = query.trim().toLowerCase();
  if (!stateId || needle.length < 1) return [];
  const prefix = `${stateId}-`;
  const hits: LiveWardHit[] = [];
  for (const ward of ensureWards()) {
    if (!ward.parentLgaId.startsWith(prefix)) continue;
    const haystack = `${ward.ward} ${ward.lgaName}`.toLowerCase();
    if (!haystack.includes(needle)) continue;
    hits.push({
      stateId,
      lgaId: ward.parentLgaId,
      lgaName: ward.lgaName,
      wardName: ward.ward,
    });
    if (hits.length >= limit) break;
  }
  return hits;
}
