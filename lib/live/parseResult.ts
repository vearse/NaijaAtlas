import type { VoteTriple } from "./score";

export type LiveEntryKind = "ward" | "unit";

export type ParsedLiveResult = VoteTriple & {
  unitLabel: string | null;
};

export type ParseLiveResult =
  | { ok: true; value: ParsedLiveResult }
  | { ok: false; error: string };

const PARTY_LINE = /^(APC|NDC|ADC)\s*:\s*(\d+)\s*$/i;
const SKIP_LINE = /^(ward|lga)\s*:/i;

/**
 * A paste must include APC, NDC, and ADC counts.
 * Ward and LGA lines are ignored — the selected ward is the record.
 * In unit mode, the remaining line is the polling-unit name.
 */
export function parseLiveResult(
  text: string,
  kind: LiveEntryKind
): ParseLiveResult {
  const votes: Partial<VoteTriple> = {};
  const extras: string[] = [];

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const party = line.match(PARTY_LINE);
    if (party) {
      const key = party[1].toLowerCase() as keyof VoteTriple;
      votes[key] = Number(party[2]);
      continue;
    }
    if (SKIP_LINE.test(line)) continue;
    extras.push(line.replace(/\s+/g, " "));
  }

  const missing = (["APC", "NDC", "ADC"] as const).filter((party) => {
    const key = party.toLowerCase() as keyof VoteTriple;
    return votes[key] == null;
  });
  if (missing.length > 0) {
    return {
      ok: false,
      error: `Include a count for ${missing.join(", ")}. Example: APC: 217`,
    };
  }

  let unitLabel: string | null = null;
  if (kind === "unit") {
    if (extras.length === 0) {
      return {
        ok: false,
        error: "Add the polling unit name on its own line.",
      };
    }
    unitLabel = extras.join(" ").slice(0, 240);
  }

  return {
    ok: true,
    value: {
      apc: votes.apc ?? 0,
      ndc: votes.ndc ?? 0,
      adc: votes.adc ?? 0,
      unitLabel,
    },
  };
}
