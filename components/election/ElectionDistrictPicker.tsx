"use client";

import Link from "next/link";
import type { PoliticsBundle } from "@/types/politics";
import { useMapStore } from "@/lib/store/mapStore";
import { colorForDistrict } from "@/lib/politics/senatorialColors";
import NationalAssemblyIntro from "./NationalAssemblyIntro";

interface ElectionDistrictPickerProps {
  politics: PoliticsBundle;
  onShowPresidential: () => void;
  onShowGovernor: () => void;
  onShowSpeculation?: () => void;
}

export default function ElectionDistrictPicker({
  politics,
  onShowPresidential,
  onShowGovernor,
  onShowSpeculation,
}: ElectionDistrictPickerProps) {
  const selectedStateIds = useMapStore((s) => s.selectedStateIds);
  const setSelectedSenatorialDistrict = useMapStore(
    (s) => s.setSelectedSenatorialDistrict
  );
  const confirmedPollingUnit = useMapStore((s) => s.confirmedPollingUnit);
  const { lookups, presidential } = politics;

  const yourDistrictId = confirmedPollingUnit
    ? (lookups.lgaToSenatorialDistrictId[confirmedPollingUnit.lgaId] ?? null)
    : null;

  const yourDistrict =
    yourDistrictId != null
      ? (lookups.districtById[yourDistrictId] ?? null)
      : null;

  const selectedDistricts =
    selectedStateIds.size === 0
      ? []
      : [...selectedStateIds].flatMap(
          (sid) => lookups.districtsByStateId[sid] ?? []
        );

  const districts = yourDistrict
    ? [
        yourDistrict,
        ...selectedDistricts.filter((d) => d.id !== yourDistrictId),
      ]
    : selectedDistricts;

  const ticketCount = presidential.candidates.length;
  const governorshipStateCount = Object.keys(
    politics.lookups.governorshipByStateId
  ).length;

  return (
    <section className="space-y-3">
      <button
        type="button"
        onClick={onShowPresidential}
        className="w-full text-left rounded-xl border border-slate-100 bg-gradient-to-r from-emerald-50 to-white px-3 py-3 shadow-sm hover:border-ng-green/40 hover:shadow transition flex items-center gap-3"
      >
        <span className="shrink-0 flex h-10 w-10 items-center justify-center rounded-lg bg-ng-green text-lg text-white shadow-sm">
          🗳️
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-bold text-text-primary block">
            Presidential candidates
          </span>
          <span className="text-xs text-text-muted block">
            All {ticketCount} tickets · 2027
          </span>
        </span>
        <span className="shrink-0 text-slate-400" aria-hidden>
          →
        </span>
      </button>

      <button
        type="button"
        onClick={onShowGovernor}
        className="w-full text-left rounded-xl border border-slate-100 bg-gradient-to-r from-emerald-50 to-white px-3 py-3 shadow-sm hover:border-ng-green/40 hover:shadow transition flex items-center gap-3"
      >
        <span className="shrink-0 flex h-10 w-10 items-center justify-center rounded-lg bg-ng-green text-lg text-white shadow-sm">
          🏛️
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-bold text-text-primary block">
            Governorship candidates
          </span>
          <span className="text-xs text-text-muted block">
            {governorshipStateCount} state
            {governorshipStateCount === 1 ? "" : "s"} published · 2027
          </span>
        </span>
        <span className="shrink-0 text-slate-400" aria-hidden>
          →
        </span>
      </button>

      {onShowSpeculation && (
        <button
          type="button"
          onClick={onShowSpeculation}
          className="w-full text-left rounded-xl border border-slate-100 bg-gradient-to-r from-violet-50 to-white px-3 py-3 shadow-sm hover:border-violet-300/60 hover:shadow transition flex items-center gap-3"
        >
          <span className="shrink-0 flex h-10 w-10 items-center justify-center rounded-lg bg-violet-700 text-lg text-white shadow-sm">
            📊
          </span>
          <span className="min-w-0 flex-1">
            <span className="font-bold text-text-primary block">
              Presidential speculation
            </span>
            <span className="text-xs text-text-muted block">
              Five 2027 tickets · What-if national map
            </span>
          </span>
          <span className="shrink-0 text-slate-400" aria-hidden>
            →
          </span>
        </button>
      )}

      <Link
        href="/civic/live"
        className="flex w-full items-center gap-3 rounded-xl border border-emerald-100 bg-gradient-to-r from-emerald-50 to-white px-3 py-3 text-left shadow-sm transition hover:border-emerald-300/60 hover:shadow"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-700 text-lg text-white shadow-sm">
          ●
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold text-text-primary">
            Live presidential result
          </span>
          <span className="block text-xs text-text-muted">
            State and LGA totals as they come in
          </span>
        </span>
        <span className="shrink-0 text-slate-400" aria-hidden>
          →
        </span>
      </Link>

      {selectedStateIds.size === 0 && <NationalAssemblyIntro />}

      <div>
        <h2 className="text-sm font-bold text-text-primary">Senate districts</h2>
        <p className="text-xs text-text-muted mt-1">
          {selectedStateIds.size === 0
            ? "Select states on the map, or find your polling unit above."
            : "Tap a district for Senate & House candidates, or click an LGA on the map."}
        </p>
      </div>

      {districts.length > 0 ? (
        <ul className="grid gap-2 sm:grid-cols-1">
          {districts.map((d) => {
            const isYour = d.id === yourDistrictId;
            return (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => setSelectedSenatorialDistrict(d.id)}
                  className={`w-full text-left rounded-xl border bg-surface-card px-3 py-3 shadow-sm hover:shadow transition flex items-center gap-3 ${
                    isYour
                      ? "border-emerald-300 ring-1 ring-emerald-200"
                      : "border-slate-100 hover:border-ng-green/40"
                  }`}
                >
                  <span
                    className="h-4 w-4 rounded-md shrink-0 ring-1 ring-black/5"
                    style={{
                      backgroundColor: colorForDistrict(lookups, d.id),
                    }}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1">
                    <span className="font-semibold text-text-primary block truncate">
                      {d.name}
                    </span>
                    <span className="text-xs text-text-muted">{d.state}</span>
                  </span>
                  {isYour && (
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800">
                      Your district
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-xl border border-dashed border-border-subtle bg-slate-50/80 px-4 py-6 text-center text-sm text-text-muted">
          Map states appear here with distinct district colors from a shared
          palette.
        </div>
      )}
    </section>
  );
}