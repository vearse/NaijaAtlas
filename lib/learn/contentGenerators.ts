/**
 * Questions built at play time from atlas content, the same way state and LGA
 * questions are built from the fact base. Each subject is one fact (a year, a
 * state, a festival). Wrong answers are drawn from the rest of that content
 * with the session RNG, so the correct id stays stable for grading while the
 * choices change from game to game.
 *
 * Adding a results file means importing it in ELECTIONS below. Festivals,
 * lakes, ports, parties, voters and the 2023–2027 offices are read from the
 * same JSON the hubs use.
 */
import statesJson from "@/data/content/states.json";
import festivalsJson from "@/data/festivals.json";
import lakesJson from "@/data/overlays/catalog/lakes.json";
import portsJson from "@/data/overlays/catalog/ports.json";
import spotlightJson from "@/data/content/ethnic-groups-spotlight.json";
import partiesJson from "@/data/politics/parties.json";
import voters2023 from "@/data/politics/registered-voters/2023.json";
import governanceJson from "@/data/compare/states/governance/2023-2027.json";
import e1979 from "@/data/politics/results/1979/presidential_results.json";
import e1983 from "@/data/politics/results/1983/presidential_results.json";
import e1993 from "@/data/politics/results/1993/presidential_results.json";
import e1999 from "@/data/politics/results/1999/presidential_results.json";
import e2003 from "@/data/politics/results/2003/presidential_results.json";
import e2007 from "@/data/politics/results/2007/presidential_results.json";
import e2011 from "@/data/politics/results/2011/presidential_results.json";
import e2015 from "@/data/politics/results/2015/presidential_results.json";
import e2019 from "@/data/politics/results/2019/presidential_results.json";
import e2023 from "@/data/politics/results/2023/presidential_results.json";
import economy2024 from "@/data/compare/states/economy/2024.json";
import type { QuestionGenerator, QuizIndex, QuizOption, QuizTopic } from "@/lib/learn/questions";
import { shuffle, type Rng } from "@/lib/learn/rng";

type Candidate = { party: string; name: string; runningMate?: string };
type ElectionFile = {
  election: { year: number };
  candidates: Candidate[];
  national: { winner?: string; byParty: Record<string, number> };
  states: { stateId: string; name?: string; votes: Record<string, number> }[];
};
type Festival = { id: string; name: string; window: string; stateName: string; venue: string; summary: string };
type Lake = { id: string; name: string; summary: string; statesCrossed: string[] };
type Port = { id: string; name: string; summary: string; statesCrossed: string[] };
type People = { id: string; name: string; motifLabel: string; zonesLabel: string; description: string };
type Office = {
  deputyGovernor?: { name?: string; party?: string };
  senators?: { name?: string; party?: string; role?: string }[];
  houseSeats?: number;
};

const ELECTIONS = [e1979, e1983, e1993, e1999, e2003, e2007, e2011, e2015, e2019, e2023] as ElectionFile[];
const HIST_YEARS = new Set([1979, 1983, 1993]);
const STATE_NAME = new Map((statesJson as { id: string; name: string }[]).map((s) => [s.id, s.name]));
const STATE_NAMES = [...STATE_NAME.values()];
const PARTIES = partiesJson.parties as Record<string, { abbreviation: string; name: string }>;
const FESTIVALS = festivalsJson as Festival[];
const LAKES = lakesJson as Lake[];
const PORTS = portsJson as Port[];
const PEOPLE = spotlightJson as People[];
const OFFICES = governanceJson as Record<string, Office>;
const VOTERS_2023 = (voters2023 as { states: Record<string, number> }).states;
const IGR_2024 = economy2024 as Record<string, { igr?: string }>;
const SKIP_FESTIVALS = new Set(["new-yam-festival", "manwu"]);

const PAD_PARTIES = ["APC", "PDP", "LP", "NNPP", "APGA", "SDP", "NPN", "UPN", "NPP", "PRP", "NRC", "GNPP", "AD", "AC"];
const PAD_NAMES = [
  "Shehu Shagari",
  "Olusegun Obasanjo",
  "Muhammadu Buhari",
  "Goodluck Jonathan",
  "Bola Ahmed Tinubu",
  "Moshood Abiola",
  "Atiku Abubakar",
  "Peter Obi",
  "Nnamdi Azikiwe",
  "Obafemi Awolowo",
  "Alex Ekwueme",
  "Kashim Shettima",
];

function pickWrong(rng: Rng, preferred: string[], pad: string[], answer: string): string[] | null {
  const seen = new Set([answer.trim().toLowerCase()]);
  const out: string[] = [];
  const take = (list: string[]) => {
    for (const item of shuffle(rng, list)) {
      const label = item.trim();
      const key = label.toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(label);
      if (out.length >= 3) return;
    }
  };
  take(preferred);
  if (out.length < 3) take(pad);
  return out.length >= 3 ? out : null;
}

function textOptions(rng: Rng, answer: string, wrong: string[]): QuizOption[] {
  return shuffle(rng, [answer, ...wrong]).map((label) => ({ id: label, label }));
}

function rankedParties(by: Record<string, number>): string[] {
  return Object.entries(by)
    .filter(([code, votes]) => code !== "others" && votes > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([code]) => code);
}

function winnerParty(e: ElectionFile): string | null {
  if (e.national.winner && e.national.winner !== "others") return e.national.winner;
  return rankedParties(e.national.byParty)[0] ?? null;
}

function candidate(e: ElectionFile, party: string): Candidate | undefined {
  return e.candidates.find((c) => c.party === party);
}

function knownState(id: string): boolean {
  return STATE_NAME.has(id);
}

function stateName(ix: QuizIndex, id: string): string {
  return ix.stateById.get(id)?.name ?? STATE_NAME.get(id) ?? id;
}

function annulled(year: number): string {
  return year === 1993 ? " The result was annulled on 24 June 1993, before a formal declaration." : "";
}

function elections(era: "history" | "politics"): ElectionFile[] {
  return ELECTIONS.filter((e) => HIST_YEARS.has(e.election.year) === (era === "history"));
}

function winnerGen(era: "history" | "politics"): QuestionGenerator {
  const rows = elections(era);
  const topic: QuizTopic = "politics";
  return {
    id: era === "history" ? "hist-election-winner" : "pol-election-winner",
    label: era === "history" ? "Past presidential winners" : "Presidential winners",
    topic,
    kind: "choice",
    subjects: () => rows.map((e) => String(e.election.year)),
    build: (id, ctx) => {
      const e = rows.find((row) => String(row.election.year) === id);
      const party = e ? winnerParty(e) : null;
      const person = e && party ? candidate(e, party) : undefined;
      if (!e || !person) return null;
      const names = e.candidates.map((c) => c.name);
      const wrong = pickWrong(ctx.rng, names, PAD_NAMES, person.name);
      if (!wrong) return null;
      return {
        prompt: `Who won the ${e.election.year} presidential election?`,
        options: textOptions(ctx.rng, person.name, wrong),
        answerId: person.name,
        answerLabel: person.name,
        hint: `The ${party} candidate.`,
        explanation: `${person.name} (${party}) led the ${e.election.year} presidential vote.${annulled(e.election.year)}`,
        learnMoreHref: "/civic",
      };
    },
  };
}

function partyGen(era: "history" | "politics"): QuestionGenerator {
  const rows = elections(era);
  const topic: QuizTopic = "politics";
  return {
    id: era === "history" ? "hist-election-party" : "pol-election-party",
    label: era === "history" ? "Past winning parties" : "Winning parties",
    topic,
    kind: "choice",
    subjects: () => rows.map((e) => String(e.election.year)),
    build: (id, ctx) => {
      const e = rows.find((row) => String(row.election.year) === id);
      const party = e ? winnerParty(e) : null;
      if (!e || !party) return null;
      const codes = e.candidates.map((c) => c.party);
      const wrong = pickWrong(ctx.rng, codes, PAD_PARTIES, party);
      if (!wrong) return null;
      const person = candidate(e, party);
      return {
        prompt: `Which party won the ${e.election.year} presidential election?`,
        options: textOptions(ctx.rng, party, wrong),
        answerId: party,
        answerLabel: party,
        hint: person ? `Its candidate was ${person.name}.` : "The party that led the national tally.",
        explanation: `${party} won the ${e.election.year} presidential election${person ? `, with ${person.name}` : ""}.${annulled(e.election.year)}`,
        learnMoreHref: "/civic",
      };
    },
  };
}

function mateGen(era: "history" | "politics"): QuestionGenerator {
  const rows = elections(era).filter((e) => {
    const party = winnerParty(e);
    return !!party && !!candidate(e, party)?.runningMate;
  });
  const topic: QuizTopic = "politics";
  return {
    id: era === "history" ? "hist-election-mate" : "pol-election-mate",
    label: "Running mates",
    topic,
    kind: "choice",
    subjects: () => rows.map((e) => String(e.election.year)),
    build: (id, ctx) => {
      const e = rows.find((row) => String(row.election.year) === id);
      const party = e ? winnerParty(e) : null;
      const person = e && party ? candidate(e, party) : undefined;
      const mate = person?.runningMate;
      if (!e || !person || !mate) return null;
      const mates = e.candidates.map((c) => c.runningMate).filter((n): n is string => !!n);
      const wrong = pickWrong(ctx.rng, mates, PAD_NAMES, mate);
      if (!wrong) return null;
      return {
        prompt: `Who was ${person.name}'s running mate in ${e.election.year}?`,
        options: textOptions(ctx.rng, mate, wrong),
        answerId: mate,
        answerLabel: mate,
        hint: `They ran on the ${party} ticket.`,
        explanation: `${mate} was the ${party} running mate to ${person.name} in ${e.election.year}.`,
        learnMoreHref: "/civic",
      };
    },
  };
}

function runnerGen(): QuestionGenerator {
  const rows = ELECTIONS.filter((e) => rankedParties(e.national.byParty).length >= 2);
  return {
    id: "pol-election-runner",
    label: "Runners-up",
    topic: "politics",
    kind: "choice",
    subjects: () => rows.map((e) => String(e.election.year)),
    build: (id, ctx) => {
      const e = rows.find((row) => String(row.election.year) === id);
      const second = e ? rankedParties(e.national.byParty)[1] : null;
      const person = e && second ? candidate(e, second) : undefined;
      if (!e || !person || !second) return null;
      const wrong = pickWrong(ctx.rng, e.candidates.map((c) => c.name), PAD_NAMES, person.name);
      if (!wrong) return null;
      return {
        prompt: `Who placed second in the ${e.election.year} presidential election?`,
        options: textOptions(ctx.rng, person.name, wrong),
        answerId: person.name,
        answerLabel: person.name,
        hint: `The ${second} candidate.`,
        explanation: `${person.name} (${second}) finished second in the ${e.election.year} presidential vote.`,
        learnMoreHref: "/civic",
      };
    },
  };
}

function stateResultGen(era: "history" | "politics"): QuestionGenerator {
  const rows = elections(era);
  const topic: QuizTopic = "politics";
  const subjects = rows.flatMap((e) =>
    e.states
      .filter((s) => knownState(s.stateId) && rankedParties(s.votes).length > 0)
      .map((s) => `${s.stateId}|${e.election.year}`)
  );
  return {
    id: era === "history" ? "hist-election-state" : "pol-election-state",
    label: era === "history" ? "Past state results" : "State results",
    topic,
    kind: "choice",
    subjects: () => subjects,
    build: (id, ctx) => {
      const [stateId, yearText] = id.split("|");
      const e = rows.find((row) => String(row.election.year) === yearText);
      const row = e?.states.find((s) => s.stateId === stateId);
      const party = row ? rankedParties(row.votes)[0] : null;
      if (!e || !row || !party || !knownState(stateId)) return null;
      const wrong = pickWrong(ctx.rng, rankedParties(row.votes), [...e.candidates.map((c) => c.party), ...PAD_PARTIES], party);
      if (!wrong) return null;
      const name = stateName(ctx.ix, stateId);
      return {
        prompt: `Which party led in ${name} in the ${e.election.year} presidential election?`,
        options: textOptions(ctx.rng, party, wrong),
        answerId: party,
        answerLabel: party,
        hint: e.election.year === 1993 ? "Unofficial collated figures — the poll was annulled." : `Look at the ${e.election.year} state tally.`,
        explanation: `${party} led the ${e.election.year} presidential vote in ${name}.${annulled(e.election.year)}`,
        learnMoreHref: "/civic",
        spotlightStateId: ctx.ix.stateById.has(stateId) ? stateId : undefined,
      };
    },
  };
}

const governorParty: QuestionGenerator = {
  id: "pol-governor-party",
  label: "Governor parties",
  topic: "politics",
  kind: "choice",
  subjects: (ix) => ix.fb.states.filter((s) => s.governorParty).map((s) => s.id),
  build: (id, ctx) => {
    const s = ctx.ix.stateById.get(id);
    if (!s?.governorParty) return null;
    const near = ctx.ix.fb.states.filter((o) => o.governorParty && o.zoneId === s.zoneId).map((o) => o.governorParty!);
    const all = ctx.ix.fb.states.map((o) => o.governorParty).filter((p): p is string => !!p);
    const wrong = pickWrong(ctx.rng, near, [...all, ...PAD_PARTIES], s.governorParty);
    if (!wrong) return null;
    const office = s.id === "NG-FC" ? "FCT Minister" : "governor";
    return {
      prompt: `Which party does the current ${office} of ${s.name} belong to?`,
      options: textOptions(ctx.rng, s.governorParty, wrong),
      answerId: s.governorParty,
      answerLabel: s.governorParty,
      hint: s.governor ? `${s.governor} holds the office for 2023–2027.` : "The 2023–2027 term.",
      explanation: `${s.governor ? `${s.governor} leads` : "The office in"} ${s.name} on the ${s.governorParty} platform for 2023–2027.`,
      learnMoreHref: `/places/${s.slug}`,
      spotlightStateId: s.id,
    };
  },
};

const deputy: QuestionGenerator = {
  id: "pol-deputy",
  label: "Deputy governors",
  topic: "politics",
  kind: "choice",
  subjects: (ix) =>
    ix.fb.states
      .filter((s) => s.id !== "NG-FC" && OFFICES[s.id]?.deputyGovernor?.name)
      .map((s) => s.id),
  build: (id, ctx) => {
    const s = ctx.ix.stateById.get(id);
    const name = s ? OFFICES[s.id]?.deputyGovernor?.name?.trim() : undefined;
    if (!s || !name) return null;
    const pool = Object.values(OFFICES)
      .map((o) => o.deputyGovernor?.name?.trim())
      .filter((n): n is string => !!n);
    const wrong = pickWrong(ctx.rng, pool, PAD_NAMES, name);
    if (!wrong) return null;
    const party = OFFICES[s.id]?.deputyGovernor?.party;
    return {
      prompt: `Who is the deputy governor of ${s.name}?`,
      options: textOptions(ctx.rng, name, wrong),
      answerId: name,
      answerLabel: name,
      hint: party ? `They serve on the ${party} ticket.` : "The 2023–2027 term.",
      explanation: `${name}${party ? ` (${party})` : ""} is deputy governor of ${s.name} for 2023–2027.`,
      learnMoreHref: `/places/${s.slug}`,
      spotlightStateId: s.id,
    };
  },
};

function senatorSubjects(): string[] {
  const ids: string[] = [];
  for (const [stateId, office] of Object.entries(OFFICES)) {
    if (!knownState(stateId)) continue;
    for (const seat of office.senators ?? []) {
      const district = seat.role?.match(/\(([^)]+)\)/)?.[1];
      if (seat.name?.trim() && district) ids.push(`${stateId}|${district}`);
    }
  }
  return ids;
}

const senators: QuestionGenerator = {
  id: "civic-senator",
  label: "Senators",
    topic: "politics",
    kind: "choice",
    subjects: () => senatorSubjects(),
  build: (id, ctx) => {
    const splitAt = id.indexOf("|");
    const stateId = id.slice(0, splitAt);
    const district = id.slice(splitAt + 1);
    const seat = OFFICES[stateId]?.senators?.find((s) => s.role?.includes(`(${district})`));
    const name = seat?.name?.trim();
    if (!name || !knownState(stateId)) return null;
    const sameState = (OFFICES[stateId]?.senators ?? []).map((s) => s.name?.trim()).filter((n): n is string => !!n);
    const all = Object.values(OFFICES)
      .flatMap((o) => o.senators ?? [])
      .map((s) => s.name?.trim())
      .filter((n): n is string => !!n);
    const wrong = pickWrong(ctx.rng, sameState, all, name);
    if (!wrong) return null;
    const state = stateName(ctx.ix, stateId);
    return {
      prompt: `Who represents ${district} in the Senate?`,
      options: textOptions(ctx.rng, name, wrong),
      answerId: name,
      answerLabel: name,
      hint: seat?.party ? `Elected on the ${seat.party} platform.` : `${state} has three Senate seats.`,
      explanation: `${name}${seat?.party ? ` (${seat.party})` : ""} is the senator for ${district}.`,
      learnMoreHref: "/civic",
      spotlightStateId: ctx.ix.stateById.has(stateId) ? stateId : undefined,
    };
  },
};

const FEATURED_PARTIES = ["APC", "PDP", "LP", "NNPP", "APGA", "SDP", "ADC", "PRP"];

const partyNames: QuestionGenerator = {
  id: "civic-party-name",
  label: "Party names",
    topic: "politics",
    kind: "choice",
    subjects: () => FEATURED_PARTIES.filter((code) => PARTIES[code]?.name),
  build: (id, ctx) => {
    const party = PARTIES[id];
    if (!party?.name) return null;
    const names = Object.values(PARTIES).map((p) => p.name);
    const wrong = pickWrong(ctx.rng, names, [], party.name);
    if (!wrong) return null;
    return {
      prompt: `What is the full name of the party abbreviated ${party.abbreviation}?`,
      options: textOptions(ctx.rng, party.name, wrong),
      answerId: party.name,
      answerLabel: party.name,
      hint: "The name INEC lists for that abbreviation.",
      explanation: `${party.abbreviation} is ${party.name}.`,
      learnMoreHref: "/civic",
    };
  },
};

function voterRows(ix: QuizIndex): { id: string; name: string; count: number }[] {
  return Object.entries(VOTERS_2023)
    .filter(([id]) => knownState(id))
    .map(([id, count]) => ({ id, name: stateName(ix, id), count }));
}

const voterCount: QuestionGenerator = {
  id: "civic-voters",
  label: "Voters' register",
  topic: "civic",
  kind: "choice",
  subjects: () => Object.keys(VOTERS_2023).filter(knownState),
  build: (id, ctx) => {
    const rows = voterRows(ctx.ix);
    const row = rows.find((r) => r.id === id);
    if (!row) return null;
    const wrongNums = pickWrong(
      ctx.rng,
      rows.map((r) => String(r.count)),
      [],
      String(row.count)
    );
    if (!wrongNums) return null;
    const options = shuffle(ctx.rng, [row.count, ...wrongNums.map(Number)]).map((n) => ({
      id: String(n),
      label: n.toLocaleString("en-NG"),
    }));
    return {
      prompt: `How many people were registered to vote in ${row.name} for the 2023 election?`,
      options,
      answerId: String(row.count),
      answerLabel: row.count.toLocaleString("en-NG"),
      hint: "INEC's register as at 5 February 2023.",
      explanation: `${row.name} had ${row.count.toLocaleString("en-NG")} registered voters in 2023.`,
      learnMoreHref: "/civic",
      spotlightStateId: row.id,
    };
  },
};

const voterExtreme: QuestionGenerator = {
  id: "civic-voter-rank",
  label: "Largest and smallest registers",
  topic: "civic",
  kind: "choice",
  subjects: () => ["most", "least"],
  build: (id, ctx) => {
    const rows = voterRows(ctx.ix);
    if (rows.length < 4) return null;
    const sorted = [...rows].sort((a, b) => b.count - a.count);
    const row = id === "least" ? sorted[sorted.length - 1] : sorted[0];
    const wrong = pickWrong(ctx.rng, rows.map((r) => r.name), STATE_NAMES, row.name);
    if (!wrong) return null;
    const most = id !== "least";
    return {
      prompt: most
        ? "Which state had the most registered voters in 2023?"
        : "Which state had the fewest registered voters in 2023?",
      options: textOptions(ctx.rng, row.name, wrong),
      answerId: row.name,
      answerLabel: row.name,
      hint: `${row.count.toLocaleString("en-NG")} people were on the register there.`,
      explanation: `${row.name} ${most ? "led" : "had the smallest"} 2023 register, at ${row.count.toLocaleString("en-NG")} voters.`,
      learnMoreHref: "/civic",
      spotlightStateId: row.id,
    };
  },
};

const houseSeats: QuestionGenerator = {
  id: "civic-house-seats",
  label: "House seats",
  topic: "civic",
  kind: "choice",
  subjects: (ix) => ix.fb.states.filter((s) => (OFFICES[s.id]?.houseSeats ?? 0) > 0).map((s) => s.id),
  build: (id, ctx) => {
    const s = ctx.ix.stateById.get(id);
    const seats = s ? OFFICES[s.id]?.houseSeats : undefined;
    if (!s || !seats) return null;
    const pool = ctx.ix.fb.states.map((o) => OFFICES[o.id]?.houseSeats).filter((n): n is number => !!n && n !== seats);
    const wrong = pickWrong(ctx.rng, [...new Set(pool)].map(String), [], String(seats));
    if (!wrong) return null;
    return {
      prompt: `How many House of Representatives seats does ${s.name} have?`,
      options: shuffle(ctx.rng, [seats, ...wrong.map(Number)]).map((n) => ({ id: String(n), label: String(n) })),
      answerId: String(seats),
      answerLabel: String(seats),
      hint: "The 2023–2027 House, from the atlas governance file.",
      explanation: `${s.name} has ${seats} seats in the House of Representatives.`,
      learnMoreHref: `/places/${s.slug}`,
      spotlightStateId: s.id,
    };
  },
};

function igrNaira(stateId: string): number | null {
  const n = Number(IGR_2024[stateId]?.igr);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function formatIgr(n: number): string {
  if (n >= 1e12) return `₦${(n / 1e12).toFixed(1)}tn`;
  if (n >= 1e9) return `₦${(n / 1e9).toFixed(1)}bn`;
  return `₦${Math.round(n).toLocaleString("en-NG")}`;
}

const igrRank: QuestionGenerator = {
  id: "data-igr-rank",
  label: "IGR face-off",
  topic: "civic",
  kind: "choice",
  subjects: (ix) => {
    const ranked = ix.fb.states
      .flatMap((s) => {
        const igr = igrNaira(s.id);
        return igr == null ? [] : [{ id: s.id, igr }];
      })
      .sort((a, b) => b.igr - a.igr);
    return ranked.slice(0, Math.max(0, ranked.length - 3)).map((row) => row.id);
  },
  build: (id, ctx) => {
    const s = ctx.ix.stateById.get(id);
    const igr = s ? igrNaira(s.id) : null;
    if (!s || igr == null) return null;
    const smaller = ctx.ix.fb.states.filter((o) => {
      const n = igrNaira(o.id);
      return n != null && n < igr;
    });
    const wrong = pickWrong(ctx.rng, smaller.map((o) => o.name), STATE_NAMES, s.name);
    if (!wrong) return null;
    return {
      prompt: "Which of these states raised the most internally generated revenue?",
      options: textOptions(ctx.rng, s.name, wrong),
      answerId: s.name,
      answerLabel: s.name,
      hint: `About ${formatIgr(igr)} in the latest atlas year.`,
      explanation: `${s.name} recorded about ${formatIgr(igr)} in IGR, more than the other choices.`,
      learnMoreHref: "/economy",
      spotlightStateId: s.id,
    };
  },
};

const festivals: QuestionGenerator = {
  id: "place-festival",
  label: "Festivals",
  topic: "nigeria",
  kind: "choice",
  subjects: () => FESTIVALS.filter((f) => !SKIP_FESTIVALS.has(f.id) && STATE_NAMES.includes(f.stateName)).map((f) => f.id),
  build: (id, ctx) => {
    const festival = FESTIVALS.find((f) => f.id === id);
    if (!festival || !STATE_NAMES.includes(festival.stateName)) return null;
    const wrong = pickWrong(ctx.rng, STATE_NAMES, [], festival.stateName);
    if (!wrong) return null;
    const state = ctx.ix.fb.states.find((s) => s.name === festival.stateName);
    return {
      prompt: `Which state is home to the ${festival.name}?`,
      options: textOptions(ctx.rng, festival.stateName, wrong),
      answerId: festival.stateName,
      answerLabel: festival.stateName,
      hint: festival.venue,
      explanation: `${festival.name} is listed in ${festival.stateName}. ${festival.summary}`,
      learnMoreHref: "/travel",
      spotlightStateId: state?.id,
    };
  },
};

const festivalMonths: QuestionGenerator = {
  id: "place-festival-month",
  label: "Festival months",
  topic: "nigeria",
  kind: "choice",
  subjects: () => {
    const months = new Set(FESTIVALS.map((f) => f.window));
    if (months.size < 4) return [];
    return FESTIVALS.filter((f) => !SKIP_FESTIVALS.has(f.id) && months.has(f.window)).map((f) => f.id);
  },
  build: (id, ctx) => {
    const festival = FESTIVALS.find((f) => f.id === id);
    if (!festival) return null;
    const wrong = pickWrong(ctx.rng, FESTIVALS.map((f) => f.window), [], festival.window);
    if (!wrong) return null;
    return {
      prompt: `In which month is the ${festival.name} held?`,
      options: textOptions(ctx.rng, festival.window, wrong),
      answerId: festival.window,
      answerLabel: festival.window,
      hint: festival.venue,
      explanation: `${festival.name} is held in ${festival.window}, in ${festival.stateName}.`,
      learnMoreHref: "/travel",
    };
  },
};

const lakes: QuestionGenerator = {
  id: "place-lake",
  label: "Lakes",
  topic: "nigeria",
  kind: "choice",
  subjects: () => LAKES.filter((l) => l.statesCrossed.some((n) => STATE_NAMES.includes(n))).map((l) => l.id),
  build: (id, ctx) => {
    const lake = LAKES.find((l) => l.id === id);
    const home = lake?.statesCrossed.find((n) => STATE_NAMES.includes(n));
    if (!lake || !home) return null;
    const exclude = new Set(lake.statesCrossed.map((n) => n.toLowerCase()));
    const pool = STATE_NAMES.filter((n) => !exclude.has(n.toLowerCase()) || n === home);
    const wrong = pickWrong(ctx.rng, pool, [], home);
    if (!wrong) return null;
    const state = ctx.ix.fb.states.find((s) => s.name === home);
    return {
      prompt: `Which state does ${lake.name} touch?`,
      options: textOptions(ctx.rng, home, wrong),
      answerId: home,
      answerLabel: home,
      hint: lake.statesCrossed.length > 1 ? `It also meets ${lake.statesCrossed.filter((n) => n !== home).join(" and ")}.` : lake.summary,
      explanation: `${lake.name} meets ${lake.statesCrossed.join(" and ")}. ${lake.summary}`,
      learnMoreHref: "/land",
      spotlightStateId: state?.id,
    };
  },
};

const ports: QuestionGenerator = {
  id: "place-port",
  label: "Ports",
  topic: "nigeria",
  kind: "choice",
  subjects: () => PORTS.filter((p) => p.statesCrossed.length === 1 && STATE_NAMES.includes(p.statesCrossed[0])).map((p) => p.id),
  build: (id, ctx) => {
    const port = PORTS.find((p) => p.id === id);
    const home = port?.statesCrossed.length === 1 ? port.statesCrossed[0] : null;
    if (!port || !home || !STATE_NAMES.includes(home)) return null;
    const wrong = pickWrong(ctx.rng, STATE_NAMES, [], home);
    if (!wrong) return null;
    const state = ctx.ix.fb.states.find((s) => s.name === home);
    return {
      prompt: `In which state is ${port.name}?`,
      options: textOptions(ctx.rng, home, wrong),
      answerId: home,
      answerLabel: home,
      hint: port.summary,
      explanation: `${port.name} is in ${home}. ${port.summary}`,
      learnMoreHref: "/economy",
      spotlightStateId: state?.id,
    };
  },
};

const peoples: QuestionGenerator = {
  id: "place-people",
  label: "Peoples",
  topic: "nigeria",
  kind: "choice",
  subjects: () => PEOPLE.map((p) => p.id),
  build: (id, ctx) => {
    const row = PEOPLE.find((p) => p.id === id);
    if (!row) return null;
    const wrong = pickWrong(ctx.rng, PEOPLE.map((p) => p.name), [], row.name);
    if (!wrong) return null;
    return {
      prompt: `Which people does the atlas spotlight with “${row.motifLabel.toLowerCase()}”?`,
      options: textOptions(ctx.rng, row.name, wrong),
      answerId: row.name,
      answerLabel: row.name,
      hint: row.zonesLabel,
      explanation: `${row.name}: ${row.description}`,
      learnMoreHref: "/people",
    };
  },
};

export const CONTENT_GENERATORS: QuestionGenerator[] = [
  winnerGen("history"),
  partyGen("history"),
  mateGen("history"),
  stateResultGen("history"),
  winnerGen("politics"),
  partyGen("politics"),
  mateGen("politics"),
  runnerGen(),
  stateResultGen("politics"),
  governorParty,
  deputy,
  senators,
  partyNames,
  voterCount,
  voterExtreme,
  houseSeats,
  igrRank,
  festivals,
  festivalMonths,
  lakes,
  ports,
  peoples,
];
