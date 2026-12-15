"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { FeatureCollection } from "geojson";
import maplibregl, { type GeoJSONSource, type Map as MapLibreMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import PartyIcon from "@/components/election/PartyIcon";
import SectionMapHeader from "@/components/workspace/SectionMapHeader";
import WorkspaceMapFooter from "@/components/workspace/WorkspaceMapFooter";
import { MAP_MIN_ZOOM, MAP_MAX_ZOOM } from "@/lib/map/constants";
import { MAP_FONT_EMPHASIS, MAP_GLYPHS } from "@/lib/map/interaction";
import type { SectionPreset } from "@/lib/map/sectionPresets";
import {
  EXTRA_LIVE_PARTIES,
  LIVE_PARTIES,
  LIVE_PARTY_COLORS,
  LIVE_PARTY_ICONS,
  LIVE_UNSET_COLOR,
  shareOf,
  totalVotes,
  type LiveParty,
  type VoteTriple,
} from "@/lib/live/score";

const LIVE_ELECTION_YEAR = 2027;

const LIVE_PRESET = {
  id: "elections",
  title: "Live presidential result",
  subtitle: `Live presidential result · ${LIVE_ELECTION_YEAR}`,
  backHref: "/civic",
  backLabel: "Civic",
  path: "/civic/live",
  status: `APC, NDC, and ADC · ${LIVE_ELECTION_YEAR} · updates as results are entered`,
} as SectionPreset;



const LIVE_REGIONS: { name: string; stateIds: string[] }[] = [
  { name: "North Central", stateIds: ["NG-BE", "NG-FC", "NG-KO", "NG-KW", "NG-NA", "NG-NI", "NG-PL"] },
  { name: "North East", stateIds: ["NG-AD", "NG-BA", "NG-BO", "NG-GO", "NG-TA", "NG-YO"] },
  { name: "North West", stateIds: ["NG-JI", "NG-KD", "NG-KN", "NG-KT", "NG-KE", "NG-SO", "NG-ZA"] },
  { name: "South East", stateIds: ["NG-AB", "NG-AN", "NG-EB", "NG-EN", "NG-IM"] },
  { name: "South South", stateIds: ["NG-AK", "NG-BY", "NG-CR", "NG-DE", "NG-ED", "NG-RI"] },
  { name: "South West", stateIds: ["NG-EK", "NG-LA", "NG-OG", "NG-ON", "NG-OS", "NG-OY"] },
];

type Area = VoteTriple & {
  id: string;
  name: string;
  leader: LiveParty | null;
  wardsUploaded?: number;
  wardsTotal?: number;
};

type Snapshot = {
  national: VoteTriple & { leader: LiveParty | null };
  states: Area[];
  lgas: Area[] | null;
  error?: string;
};

function formatCount(value: number): string {
  return value.toLocaleString("en-NG");
}

function areaDetail(area: Area): string {
  const leader = area.leader ? `${area.leader} leads` : "No result yet";
  const total = formatCount(totalVotes(area));
  if (area.wardsTotal != null && area.wardsTotal > 0) {
    return `${area.wardsUploaded ?? 0}/${area.wardsTotal} wards uploaded · ${leader} · ${total} votes`;
  }
  return `${leader} · ${total} votes`;
}

function boundsOf(geo: FeatureCollection): [[number, number], [number, number]] | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const walk = (coords: unknown) => {
    if (!Array.isArray(coords)) return;
    if (typeof coords[0] === "number" && typeof coords[1] === "number") {
      minX = Math.min(minX, coords[0]);
      maxX = Math.max(maxX, coords[0]);
      minY = Math.min(minY, coords[1]);
      maxY = Math.max(maxY, coords[1]);
      return;
    }
    for (const child of coords) walk(child);
  };
  for (const feature of geo.features) {
    walk((feature.geometry as { coordinates?: unknown } | null)?.coordinates);
  }
  if (!Number.isFinite(minX)) return null;
  return [
    [minX, minY],
    [maxX, maxY],
  ];
}

function cloneGeo(geo: FeatureCollection): FeatureCollection {
  return JSON.parse(JSON.stringify(geo)) as FeatureCollection;
}

function paintFeatures(
  geo: FeatureCollection,
  areas: Area[],
  focusedId?: string | null
): FeatureCollection {
  const byId = new Map(areas.map((area) => [area.id, area]));
  for (const feature of geo.features) {
    const props = (feature.properties ?? {}) as { id?: string };
    const area = props.id ? byId.get(props.id) : undefined;
    feature.properties = {
      ...props,
      fill: area?.leader ? LIVE_PARTY_COLORS[area.leader] : LIVE_UNSET_COLOR,
      focused: props.id && props.id === focusedId ? 1 : 0,
    };
  }
  return geo;
}

export default function LiveResultsWorkspace() {
  const mapNode = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const selectedRef = useRef<string | null>(null);
  const fittedKeyRef = useRef<string | null>(null);
  const redrawRef = useRef<(() => void) | null>(null);
  const stateGeoRef = useRef<FeatureCollection | null>(null);
  const lgaGeoRef = useRef<{ id: string; geo: FeatureCollection } | null>(null);
  const lgaRef = useRef<string | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stateId, setStateId] = useState<string | null>(null);
  const [lgaId, setLgaId] = useState<string | null>(null);

  useEffect(() => {
    selectedRef.current = stateId;
  }, [stateId]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const query = stateId ? `?state=${encodeURIComponent(stateId)}` : "";
        const response = await fetch(`/api/live/results${query}`, { cache: "no-store" });
        const body = (await response.json()) as Snapshot;
        if (!response.ok) throw new Error(body.error ?? "Could not load results.");
        if (!cancelled) {
          setSnapshot(body);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load results.");
        }
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 30000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [stateId]);

  useEffect(() => {
    const node = mapNode.current;
    if (!node || mapRef.current) return;
    const map = new maplibregl.Map({
      container: node,
      style: {
        version: 8,
        glyphs: MAP_GLYPHS,
        sources: {},
        layers: [
          {
            id: "bg",
            type: "background",
            paint: { "background-color": "#dbe5ee" },
          },
        ],
      },
      center: [8.4, 9.2],
      zoom: 5.1,
      minZoom: MAP_MIN_ZOOM,
      maxZoom: MAP_MAX_ZOOM,
      attributionControl: false,
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    let lastHeight = 0;
    const syncSize = () => {
      const parent = node.parentElement;
      const next = parent?.clientHeight ?? 0;
      node.style.width = "100%";
      node.style.height = "100%";
      map.resize();
      if (next > 0 && Math.abs(next - lastHeight) > 40) {
        lastHeight = next;
        fittedKeyRef.current = null;
        redrawRef.current?.();
      }
    };
    const observer = new ResizeObserver(() => syncSize());
    observer.observe(node.parentElement ?? node);
    map.on("load", () => {
      const empty: FeatureCollection = { type: "FeatureCollection", features: [] };
      map.addSource("states", { type: "geojson", data: empty });
      map.addSource("lgas", { type: "geojson", data: empty });
      map.addLayer({
        id: "state-fill",
        type: "fill",
        source: "states",
        paint: {
          "fill-color": ["coalesce", ["get", "fill"], LIVE_UNSET_COLOR],
          "fill-opacity": ["case", ["==", ["get", "focused"], 1], 0.45, 0.92],
        },
      });
      map.addLayer({
        id: "state-line",
        type: "line",
        source: "states",
        paint: {
          "line-color": [
            "case",
            ["==", ["get", "focused"], 1],
            "#043828",
            "#3f5c4c",
          ],
          "line-width": ["case", ["==", ["get", "focused"], 1], 2.4, 1.05],
        },
      });
      map.addLayer({
        id: "lga-fill",
        type: "fill",
        source: "lgas",
        paint: {
          "fill-color": ["coalesce", ["get", "fill"], LIVE_UNSET_COLOR],
          "fill-opacity": ["case", ["==", ["get", "focused"], 1], 1, 0.9],
        },
      });
      map.addLayer({
        id: "lga-line",
        type: "line",
        source: "lgas",
        paint: {
          "line-color": [
            "case",
            ["==", ["get", "focused"], 1],
            "#0f172a",
            "#ffffff",
          ],
          "line-width": ["case", ["==", ["get", "focused"], 1], 2.2, 1],
        },
      });
      map.addLayer({
        id: "state-labels",
        type: "symbol",
        source: "states",
        minzoom: 4,
        layout: {
          "text-field": ["get", "name"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 5, 10, 7, 11, 9, 12],
          "text-anchor": "center",
          "text-allow-overlap": true,
          "text-ignore-placement": true,
          "text-font": [MAP_FONT_EMPHASIS],
          "text-max-width": 10,
        },
        paint: {
          "text-color": [
            "case",
            ["==", ["get", "focused"], 1],
            "#0f172a",
            "#1e293b",
          ],
          "text-halo-color": "#ffffff",
          "text-halo-width": 2,
          "text-halo-blur": 0.5,
        },
      });
      const onAreaClick = (event: maplibregl.MapMouseEvent) => {
        const top = event.features?.find(
          (feature) =>
            feature.layer.id === "lga-fill" || feature.layer.id === "state-fill"
        );
        const id = top?.properties?.id;
        if (typeof id !== "string") return;
        if (top.layer.id === "lga-fill") setLgaId(id);
        else {
          setLgaId(null);
          setStateId(id);
        }
      };
      map.on("click", "state-fill", onAreaClick);
      map.on("click", "lga-fill", onAreaClick);
      for (const layer of ["state-fill", "lga-fill"]) {
        map.on("mouseenter", layer, () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", layer, () => {
          map.getCanvas().style.cursor = "";
        });
      }
      syncSize();
      redrawRef.current?.();
    });
    mapRef.current = map;
    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !snapshot) return;
    let cancelled = false;
    const draw = async () => {
      if (!map.isStyleLoaded()) return;
      const statesSource = map.getSource("states") as GeoJSONSource | undefined;
      const lgasSource = map.getSource("lgas") as GeoJSONSource | undefined;
      if (!statesSource || !lgasSource) return;

      if (!stateGeoRef.current) {
        const response = await fetch("/geo/nigeria-adm1.geojson");
        if (!response.ok || cancelled) return;
        stateGeoRef.current = (await response.json()) as FeatureCollection;
      }

      const stateGeo = paintFeatures(
        cloneGeo(stateGeoRef.current),
        snapshot.states,
        stateId
      );
      statesSource.setData(stateGeo);

      if (stateId) {
        if (lgaGeoRef.current?.id !== stateId) {
          const response = await fetch(`/geo/lgas/${stateId}.geojson`);
          if (!response.ok || cancelled) return;
          lgaGeoRef.current = {
            id: stateId,
            geo: (await response.json()) as FeatureCollection,
          };
        }
        const lgaGeo = paintFeatures(
          cloneGeo(lgaGeoRef.current.geo),
          snapshot.lgas ?? [],
          lgaId
        );
        lgasSource.setData(lgaGeo);
      } else {
        lgasSource.setData({ type: "FeatureCollection", features: [] });
      }

      const fitKey = lgaId ? `lga:${lgaId}` : stateId ? `state:${stateId}` : "national";
      if (fittedKeyRef.current !== fitKey) {
        let bounds: [[number, number], [number, number]] | null = null;
        if (lgaId && lgaGeoRef.current?.id === stateId) {
          const feature = lgaGeoRef.current.geo.features.find((f) => {
            const id = (f.properties as { id?: string } | null)?.id;
            return id === lgaId;
          });
          bounds = feature
            ? boundsOf({ type: "FeatureCollection", features: [feature] })
            : boundsOf(lgaGeoRef.current.geo);
        } else if (stateId && lgaGeoRef.current?.id === stateId) {
          bounds = boundsOf(lgaGeoRef.current.geo);
        } else {
          bounds = boundsOf(stateGeo);
        }
        if (bounds) {
          fittedKeyRef.current = fitKey;
          map.resize();
          map.fitBounds(bounds, { padding: 28, duration: 0 });
        }
      }
    };
    redrawRef.current = () => {
      if (!cancelled) void draw();
    };
    void draw();
    return () => {
      cancelled = true;
    };
  }, [snapshot, stateId, lgaId]);

  const statesById = useMemo(() => {
    const map = new Map<string, Area>();
    for (const state of snapshot?.states ?? []) map.set(state.id, state);
    return map;
  }, [snapshot]);

  const selectedState = stateId ? statesById.get(stateId) ?? null : null;
  const focus = stateId && snapshot?.lgas ? selectedState : snapshot?.national ?? null;
  const reporting = snapshot?.states.filter((state) => totalVotes(state) > 0).length ?? 0;

  return (
    <div className="flex min-h-screen flex-col bg-surface-canvas text-text-primary">
      <SectionMapHeader preset={LIVE_PRESET} />
      <main
        data-capture-root="workspace"
        className="mx-auto flex h-[calc(100dvh-6.5rem)] w-full max-w-[1680px] min-h-0 flex-none flex-col overflow-hidden [--panel-w:min(560px,42vw)] [--panel-wx:620px] lg:flex-row lg:gap-5 lg:p-5"
      >
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col p-2 lg:p-0">
          <div
            data-capture-root="map"
            className="relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-[#dbe5ee]"
          >
            <div ref={mapNode} className="h-full w-full" />
            <div className="pointer-events-none absolute bottom-6 right-3 z-10 max-w-[260px] rounded-xl border border-border-subtle/90 bg-surface-card/95 px-3 py-2 shadow-sm backdrop-blur-sm">
              <div className="flex flex-wrap gap-x-3 gap-y-1.5">
                {LIVE_PARTIES.map((party) => (
                  <span
                    key={party}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-text-secondary"
                  >
                    <PartyIcon icon={LIVE_PARTY_ICONS[party]} abbreviation={party} size="xs" />
                    {party}
                  </span>
                ))}
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-text-secondary">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: LIVE_UNSET_COLOR }} />
                  No result
                </span>
              </div>
              <p className="mt-1.5 text-[10px] text-text-muted">
                {reporting}/37 states reporting
              </p>
            </div>
          </div>
        </div>

        <aside
          data-capture-root="panel"
          className="flex h-full min-h-0 w-full shrink-0 flex-col border-t border-border-subtle/80 bg-surface-card lg:w-[var(--panel-w,400px)] lg:border-l lg:border-t-0 xl:w-[var(--panel-wx,420px)]"
        >
          {stateId ? (
            <StateResultPanel
              stateName={selectedState?.name ?? "State"}
              focus={focus}
              lgas={snapshot?.lgas ?? []}
              lgaId={lgaId}
              error={error}
              onBack={() => {
                setStateId(null);
                setLgaId(null);
              }}
              onSelectLga={setLgaId}
            />
          ) : (
            <NationalResultPanel
              focus={focus}
              statesById={statesById}
              reporting={reporting}
              error={error}
              onSelectState={(id) => {
                setLgaId(null);
                setStateId(id);
              }}
            />
          )}
        </aside>
      </main>
      <WorkspaceMapFooter />
    </div>
  );
}

function NationalResultPanel({
  focus,
  statesById,
  reporting,
  error,
  onSelectState,
}: {
  focus: (VoteTriple & { leader: LiveParty | null }) | null;
  statesById: Map<string, Area>;
  reporting: number;
  error: string | null;
  onSelectState: (id: string) => void;
}) {
  const [showMoreParties, setShowMoreParties] = useState(false);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b border-border-subtle bg-surface-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex rounded-full bg-primary-container px-3 py-1 text-xs font-bold text-white">
            Live result · {LIVE_ELECTION_YEAR}
          </span>
          <span className="text-[11px] font-semibold text-text-muted">
            {reporting}/37 states reporting
          </span>
        </div>
        <h2 className="mt-2 text-lg font-bold text-text-primary">Nigeria</h2>
        <p className="mt-1 text-xs text-text-muted">
          Open a state to see each local government, on the map and in this panel.
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {LIVE_PARTIES.map((party) => (
            <span
              key={party}
              className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-white px-2 py-0.5 text-[10px] font-bold text-text-secondary"
            >
              <PartyIcon icon={LIVE_PARTY_ICONS[party]} abbreviation={party} size="xs" />
              {party}
            </span>
          ))}
          {showMoreParties &&
            EXTRA_LIVE_PARTIES.map((party) => (
              <span
                key={party}
                className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-white px-2 py-0.5 text-[10px] font-bold text-text-secondary"
              >
                <PartyIcon icon={LIVE_PARTY_ICONS[party]} abbreviation={party} size="xs" />
                {party}
              </span>
            ))}
        </div>
        <button
          type="button"
          onClick={() => setShowMoreParties((v) => !v)}
          className="mt-2 text-[11px] font-semibold text-primary hover:underline"
        >
          {showMoreParties ? "View less" : "View more parties"}
        </button>
        {error && <p className="mt-2 text-sm text-rose-700">{error}</p>}
        {focus && <VoteBlock votes={focus} leader={focus.leader} />}
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {LIVE_REGIONS.map((region) => (
          <section key={region.name} className="space-y-1.5">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
              {region.name}
            </h3>
            <ul className="space-y-1.5">
              {region.stateIds.map((id) => {
                const area = statesById.get(id);
                if (!area) return null;
                return (
                  <li key={id}>
                    <AreaButton area={area} active={false} onClick={() => onSelectState(id)} />
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function StateResultPanel({
  stateName,
  focus,
  lgas,
  lgaId,
  error,
  onBack,
  onSelectLga,
}: {
  stateName: string;
  focus: (Area & { leader: LiveParty | null }) | (VoteTriple & { leader: LiveParty | null }) | null;
  lgas: Area[];
  lgaId: string | null;
  error: string | null;
  onBack: () => void;
  onSelectLga: (id: string) => void;
}) {
  const [showMoreParties, setShowMoreParties] = useState(false);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b border-border-subtle bg-surface-card p-4">
        <button
          type="button"
          onClick={onBack}
          className="text-xs font-semibold text-primary hover:underline"
        >
          ← All states
        </button>
        <h2 className="mt-2 text-lg font-bold text-text-primary">{stateName}</h2>
        <p className="mt-1 text-xs text-text-muted">
          Local governments for this state. The map colors each one by the leading party.
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {LIVE_PARTIES.map((party) => (
            <span
              key={party}
              className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-white px-2 py-0.5 text-[10px] font-bold text-text-secondary"
            >
              <PartyIcon icon={LIVE_PARTY_ICONS[party]} abbreviation={party} size="xs" />
              {party}
            </span>
          ))}
          {showMoreParties &&
            EXTRA_LIVE_PARTIES.map((party) => (
              <span
                key={party}
                className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-white px-2 py-0.5 text-[10px] font-bold text-text-secondary"
              >
                <PartyIcon icon={LIVE_PARTY_ICONS[party]} abbreviation={party} size="xs" />
                {party}
              </span>
            ))}
        </div>
        <button
          type="button"
          onClick={() => setShowMoreParties((v) => !v)}
          className="mt-2 text-[11px] font-semibold text-primary hover:underline"
        >
          {showMoreParties ? "View less" : "View more parties"}
        </button>
        {error && <p className="mt-2 text-sm text-rose-700">{error}</p>}
        {focus && (
          <section className="mt-3 rounded-xl border border-border-subtle bg-slate-50 p-3">
            <VoteBlock votes={focus} leader={focus.leader} />
            {"wardsTotal" in focus && focus.wardsTotal != null && focus.wardsTotal > 0 && (
              <p className="mt-2 text-[11px] text-text-muted">
                <span className="font-semibold text-text-secondary">
                  {focus.wardsUploaded ?? 0}/{focus.wardsTotal} wards uploaded
                </span>
              </p>
            )}
          </section>
        )}
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        <ul className="space-y-1.5">
          {lgas.map((area) => (
            <li key={area.id}>
              <AreaButton
                area={area}
                active={area.id === lgaId}
                onClick={() => onSelectLga(area.id)}
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function AreaButton({
  area,
  active,
  onClick,
}: {
  area: Area;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
        active
          ? "border-primary-container bg-emerald-50/80"
          : "border-border-subtle hover:bg-slate-50"
      }`}
    >
      {area.leader ? (
        <PartyIcon
          icon={LIVE_PARTY_ICONS[area.leader]}
          abbreviation={area.leader}
          size="md"
        />
      ) : (
        <span
          className="h-8 w-8 shrink-0 rounded-full bg-slate-200"
          aria-hidden
        />
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-text-primary">{area.name}</span>
        <span className="block text-[11px] text-text-muted">{areaDetail(area)}</span>
      </span>
      {totalVotes(area) === 0 && (
        <span className="shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-500">
          Unset
        </span>
      )}
    </button>
  );
}

function VoteBlock({
  votes,
  leader,
}: {
  votes: VoteTriple;
  leader: LiveParty | null;
}) {
  const total = totalVotes(votes);
  return (
    <div className="mt-3 space-y-2">
      <p className="text-sm text-text-secondary">
        {leader ? (
          <>
            <span className="font-bold" style={{ color: LIVE_PARTY_COLORS[leader] }}>
              {leader}
            </span>{" "}
            leads · {formatCount(total)} votes
          </>
        ) : total > 0 ? (
          <>Tie · {formatCount(total)} votes</>
        ) : (
          "Waiting for the first ward or polling unit."
        )}
      </p>
      {LIVE_PARTIES.map((party) => {
        const count = party === "APC" ? votes.apc : party === "NDC" ? votes.ndc : votes.adc;
        const share = shareOf(votes, party);
        return (
          <div key={party}>
            <div className="mb-1 flex items-baseline justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: LIVE_PARTY_COLORS[party] }}>
                <PartyIcon icon={LIVE_PARTY_ICONS[party]} abbreviation={party} size="xs" />
                {party}
              </span>
              <span className="tabular-nums text-text-secondary">
                {formatCount(count)} · {share.toFixed(1)}%
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.min(100, share)}%`,
                  backgroundColor: LIVE_PARTY_COLORS[party],
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
