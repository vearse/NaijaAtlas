import statesJson from "@/data/locations/states.json";
import regionsJson from "@/data/locations/regions.json";
import lgasJson from "@/data/locations/lgas.json";
import generalJson from "@/data/compare/states/general.json";
import geographyJson from "@/data/compare/states/geography.json";
import governanceJson from "@/data/compare/states/governance/2023-2027.json";
import lgaGeneralJson from "@/data/compare/lgas/general.json";
import countryGeneralJson from "@/data/compare/country/general.json";
import { loadStateFacts } from "@/lib/server/stateFacts";
import type {
  QuizFactBase,
  QuizLgaFacts,
  QuizStateFacts,
} from "@/lib/learn/factBase";

type StateRow = {
  id: string;
  slug: string;
  name: string;
  regionId: string;
  regionName: string;
  lgaCount: number;
};
type RegionRow = { id: string; name: string; color: string; stateIds: string[] };
type LgaRow = {
  id: string;
  name: string;
  parentId: string;
  wardCount?: number;
  areaKm2?: number | null;
};
type GeneralRow = Record<string, unknown>;
type LgaGeneralRow = Record<string, unknown>;
type GovernanceRow = { governor?: { name?: string; party?: string } };

const STATES = statesJson as StateRow[];
const REGIONS = regionsJson as RegionRow[];
const LGA_ROWS = lgasJson as LgaRow[];
const GENERAL = generalJson as Record<string, GeneralRow>;
const GEOGRAPHY = geographyJson as Record<string, GeneralRow>;
const GOVERNANCE = governanceJson as Record<string, GovernanceRow>;
const LGA_GENERAL = lgaGeneralJson as Record<string, LgaGeneralRow>;
const COUNTRY = (countryGeneralJson as Record<string, GeneralRow>).NG ?? {};

function text(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t === "" || t === "—" ? null : t;
}

function year(v: unknown): number | null {
  const m = String(v ?? "").match(/\b(1[89]\d\d|20\d\d)\b/);
  return m ? Number(m[1]) : null;
}

function yesNo(v: unknown): boolean | null {
  const t = text(v)?.toLowerCase();
  return t === "yes" ? true : t === "no" ? false : null;
}

function list(v: unknown, sep: RegExp): string[] {
  if (Array.isArray(v)) return v.map(text).filter((x): x is string => !!x);
  const t = text(v);
  return t ? t.split(sep).map((s) => s.trim()).filter(Boolean) : [];
}

let cached: QuizFactBase | null = null;

/**
 * Builds the quiz fact base from the same registries the hubs read.
 * JSON is imported so Netlify/serverless bundles include it (fs.readFile
 * from process.cwd() is missing in isolated API functions).
 */
export function loadLearnFactBase(_root = process.cwd()): QuizFactBase {
  if (cached) return cached;

  const facts = loadStateFacts();
  const idByName = new Map(STATES.map((s) => [s.name.toLowerCase(), s.id]));
  idByName.set("nasarawa", "NG-NA");
  idByName.set("fct", "NG-FC");
  idByName.set("abuja", "NG-FC");

  const quizStates: QuizStateFacts[] = STATES.map((s) => {
    const g = GENERAL[s.id] ?? {};
    const geo = GEOGRAPHY[s.id] ?? {};
    const gov = GOVERNANCE[s.id]?.governor;
    return {
      id: s.id,
      slug: s.slug,
      name: s.name,
      zoneId: s.regionId,
      zoneName: s.regionName,
      capital: text(g.capital) ?? facts[s.id]?.capital ?? null,
      nickname: text(g.nickname),
      yearCreated: year(g.yearCreated),
      majorCities: list(g.majorCities, /;/),
      languages: list(g.languages, /;/),
      landAreaKm2: facts[s.id]?.landAreaKm2 ?? null,
      population: facts[s.id]?.population ?? null,
      lgaCount: s.lgaCount,
      borderingStateIds: list(geo.borderingStates, /·|;|,/)
        .map((n) => idByName.get(n.toLowerCase()))
        .filter((x): x is string => !!x),
      hasCoastline: yesNo(geo.hasCoastline),
      hasIntlBorder: yesNo(geo.hasIntlBorder),
      largestLga: text(geo.largestLga),
      smallestLga: text(geo.smallestLga),
      governor: text(gov?.name),
      governorParty: text(gov?.party),
    };
  });

  const lgas: QuizLgaFacts[] = LGA_ROWS.map((l) => {
    const g = LGA_GENERAL[l.id] ?? {};
    return {
      id: l.id,
      name: l.name,
      stateId: l.parentId,
      headquarters: text(g.headquarters),
      yearCreated: year(g.yearCreated),
      nickname: text(g.nickname),
      majorTowns: list(g.majorTowns, /;/),
      landmarks: list(g.landmarks, /;/),
      areaKm2: typeof l.areaKm2 === "number" && l.areaKm2 > 0 ? l.areaKm2 : null,
      wardCount: typeof l.wardCount === "number" && l.wardCount > 0 ? l.wardCount : null,
    };
  });

  cached = {
    country: {
      officialName: text(COUNTRY.officialName),
      capital: text(COUNTRY.capital),
      independence: text(COUNTRY.independence),
      republic: text(COUNTRY.republic),
      currency: text(COUNTRY.currency),
      timezone: text(COUNTRY.timezone),
      callingCode: text(COUNTRY.callingCode),
      lgaTotal: Math.max(Object.keys(LGA_GENERAL).length, lgas.length),
    },
    zones: REGIONS.map((r) => ({
      id: r.id,
      name: r.name,
      color: r.color,
      stateIds: r.stateIds,
    })),
    states: quizStates,
    lgas,
  };
  return cached;
}
