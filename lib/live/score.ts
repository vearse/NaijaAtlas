export const LIVE_PARTIES = ["APC", "NDC", "ADC"] as const;
export type LiveParty = (typeof LIVE_PARTIES)[number];

export const EXTRA_LIVE_PARTIES = ["PDP", "AAC", "NNPP", "APM"] as const;
export type ExtraLiveParty = (typeof EXTRA_LIVE_PARTIES)[number];
export type AnyLiveParty = LiveParty | ExtraLiveParty;

export const LIVE_PARTY_COLORS: Record<AnyLiveParty, string> = {
  APC: "#126638",
  NDC: "#2E5DAC",
  ADC: "#7C3AED",
  PDP: "#C1272D",
  AAC: "#DC2626",
  NNPP: "#D97706",
  APM: "#2563EB",
};

export const LIVE_PARTY_ICONS: Record<AnyLiveParty, string> = {
  APC: "https://inecnigeria.org/_nuxt/all-progressives-congress-apc_logo.CSXCWB6p.jpg",
  NDC: "https://inecnigeria.org/_nuxt/nigeria-democratic-congress_logo.BRx6oQl5.jpeg",
  ADC: "https://inecnigeria.org/_nuxt/african-democratic-congress-adc_logo.DBilnanA.jpg",
  PDP: "https://inecnigeria.org/_nuxt/peoples-democratic-party-pdp_logo.D7bjcnnk.png",
  AAC: "https://inecnigeria.org/_nuxt/african-action-congress-aac_logo.BkeI78Kk.jpg",
  NNPP: "https://inecnigeria.org/_nuxt/new-nigeria-peoples-party-nnpp_logo.DkfmFai5.jpg",
  APM: "https://inecnigeria.org/_nuxt/allied-peoples-movement-apm_logo.DAKeZ_Mj.png",
};

export const LIVE_UNSET_COLOR = "#e2e8f0";

export type VoteTriple = {
  apc: number;
  ndc: number;
  adc: number;
};

export const EMPTY_VOTES: VoteTriple = { apc: 0, ndc: 0, adc: 0 };

export function totalVotes(votes: VoteTriple): number {
  return votes.apc + votes.ndc + votes.adc;
}

export function addVotes(left: VoteTriple, right: VoteTriple): VoteTriple {
  return {
    apc: left.apc + right.apc,
    ndc: left.ndc + right.ndc,
    adc: left.adc + right.adc,
  };
}

/** Leading party. A tie, or no votes, returns null. */
export function leaderOf(votes: VoteTriple): LiveParty | null {
  const ranked = [
    { party: "APC" as const, votes: votes.apc },
    { party: "NDC" as const, votes: votes.ndc },
    { party: "ADC" as const, votes: votes.adc },
  ].sort((a, b) => b.votes - a.votes);
  if (ranked[0].votes <= 0 || ranked[0].votes === ranked[1].votes) return null;
  return ranked[0].party;
}

export function shareOf(votes: VoteTriple, party: LiveParty): number {
  const total = totalVotes(votes);
  if (total <= 0) return 0;
  const count = party === "APC" ? votes.apc : party === "NDC" ? votes.ndc : votes.adc;
  return Math.round((count / total) * 1000) / 10;
}
