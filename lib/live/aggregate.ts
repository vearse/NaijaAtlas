import { addVotes, EMPTY_VOTES, type VoteTriple } from "./score";
import type { LiveEntryKind } from "./parseResult";

export type LiveEntryRow = VoteTriple & {
  stateId: string;
  lgaId: string;
  wardName: string;
  kind: LiveEntryKind;
  unitLabel: string;
};

export type AreaTally = VoteTriple & {
  id: string;
  name: string;
};

function wardKey(row: Pick<LiveEntryRow, "lgaId" | "wardName">): string {
  return `${row.lgaId}\u0000${row.wardName}`;
}

/** Ward total wins when both a ward paste and unit pastes exist. */
export function tallyWards(rows: LiveEntryRow[]): Map<string, VoteTriple & { lgaId: string; stateId: string }> {
  const grouped = new Map<string, LiveEntryRow[]>();
  for (const row of rows) {
    const key = wardKey(row);
    const list = grouped.get(key) ?? [];
    list.push(row);
    grouped.set(key, list);
  }

  const wards = new Map<string, VoteTriple & { lgaId: string; stateId: string }>();
  for (const [key, list] of grouped) {
    const wardRow = list.find((row) => row.kind === "ward");
    const votes = wardRow
      ? { apc: wardRow.apc, ndc: wardRow.ndc, adc: wardRow.adc }
      : list
          .filter((row) => row.kind === "unit")
          .reduce<VoteTriple>((sum, row) => addVotes(sum, row), EMPTY_VOTES);
    const sample = list[0];
    wards.set(key, { ...votes, lgaId: sample.lgaId, stateId: sample.stateId });
  }
  return wards;
}

export function tallyBy(
  wards: Iterable<VoteTriple & { lgaId: string; stateId: string }>,
  idOf: (row: { lgaId: string; stateId: string }) => string
): Map<string, VoteTriple> {
  const totals = new Map<string, VoteTriple>();
  for (const ward of wards) {
    const id = idOf(ward);
    totals.set(id, addVotes(totals.get(id) ?? EMPTY_VOTES, ward));
  }
  return totals;
}
