import {
  aggregatePresidentialByZone,
  formatShare,
  formatVotes,
  stateWinnerParty,
} from "@/lib/election/zoneAggregate";
import type { ZoneBoardProps } from "@/components/zones/ZoneBoard";
import type { RegionLocation, StateLocation } from "@/types/location";
import type {
  PresidentialResultCandidate,
  PresidentialResultsBundle,
} from "@/types/politics";

function surname(candidate: PresidentialResultCandidate): string {
  return candidate.name.split(" ").filter(Boolean).pop() ?? candidate.party;
}

function zoneCaption(
  results: PresidentialResultsBundle,
  region: RegionLocation,
  candidateByParty: Record<string, PresidentialResultCandidate>
): string {
  const byStateId = new Map(results.states.map((s) => [s.stateId, s]));
  const wins: Record<string, number> = {};

  for (const stateId of region.stateIds) {
    const row = byStateId.get(stateId);
    if (!row || row.percentOnly) continue;
    const party = stateWinnerParty(row);
    wins[party] = (wins[party] ?? 0) + 1;
  }

  const tally = Object.entries(wins)
    .filter(([party]) => party !== "others")
    .sort((a, b) => b[1] - a[1])
    .map(([party, count]) => {
      const label = candidateByParty[party]
        ? surname(candidateByParty[party])
        : party;
      return `${label} ${count}`;
    });

  if (tally.length === 0) return "No published state-level totals for this zone.";

  const stateWord = region.stateIds.length === 1 ? "state" : "states";
  return `State pluralities: ${tally.join(", ")} (${region.stateIds.length} ${stateWord}).`;
}

export function buildElectionZoneBoard(
  results: PresidentialResultsBundle,
  regions: RegionLocation[],
  states: StateLocation[],
  options?: { compact?: boolean }
): ZoneBoardProps {
  const compact = options?.compact ?? false;
  const zones = aggregatePresidentialByZone(
    results,
    regions,
    states,
    results.candidates
  );
  const candidateByParty = Object.fromEntries(
    results.candidates.map((c) => [c.party, c])
  ) as Record<string, PresidentialResultCandidate>;
  const parties = results.candidates.map((c) => c.party);
  const regionById = new Map(regions.map((r) => [r.id, r]));

  const leaderCounts: Record<string, number> = {};
  for (const z of zones) {
    leaderCounts[z.leader] = (leaderCounts[z.leader] ?? 0) + 1;
  }

  const chips = parties
    .filter((p) => (leaderCounts[p] ?? 0) > 0)
    .map((p) => ({
      label: `${surname(candidateByParty[p]).toUpperCase()} ${
        leaderCounts[p]
      } zone${leaderCounts[p] === 1 ? "" : "s"}`,
      color: candidateByParty[p]?.color ?? "#126638",
    }));

  const winner = results.candidates.find(
    (c) => c.party === results.national.winner
  );

  return {
    kicker: `${results.election.year} PRESIDENTIAL ELECTION`,
    title: "How the six zones voted",
    subtitle: `Plurality in each geopolitical zone · ${results.candidates
      .slice(0, 3)
      .map((c) => surname(c))
      .join(", ")} and others.`,
    summaryChips: compact ? [] : chips,
    zones: zones.map((z) => {
      const rows = parties
        .map((party) => ({
          label: candidateByParty[party] ? surname(candidateByParty[party]) : party,
          sub: party,
          value: z.shares[party] ?? 0,
          display: formatShare(z.shares[party] ?? 0),
          color: candidateByParty[party]?.color ?? "#64748b",
        }))
        .sort((a, b) => b.value - a.value);

      const led = candidateByParty[z.leader]
        ? surname(candidateByParty[z.leader]).toUpperCase()
        : z.leader.toUpperCase();

      const region = regionById.get(z.regionId);

      return {
        id: z.regionId,
        name: z.regionName,
        members: z.stateNames,
        badge: { label: `LED ${led}`, color: z.leaderColor },
        rows,
        note: region
          ? zoneCaption(results, region, candidateByParty)
          : undefined,
        accent: z.leaderColor,
      };
    }),
    footer: compact
      ? undefined
      : {
          kicker: "NATIONAL RESULT · DECLARED BY INEC",
          headline: `${
            winner ? surname(winner) : "The winner"
          } won the presidency. The zones split ${chips.length} ways.`,
          stats: results.candidates.map((c) => {
            const votes = results.national.byParty[c.party] ?? 0;
            const share =
              results.national.validVotes > 0
                ? (votes / results.national.validVotes) * 100
                : 0;
            return {
              label: `${surname(c)} · ${c.party}`,
              value: `${formatVotes(votes)} · ${formatShare(share)}`,
              color: c.color,
            };
          }),
        },
  };
}