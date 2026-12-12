"use client";

import { forwardRef, useMemo } from "react";
import { NIGERIA_STATE_PATHS, NIGERIA_VIEW_BOX } from "@/data/geo/hubThumbs";
import { colorForParty, partyLabel } from "@/lib/speculation/constants";
import type { NationalAggregate } from "@/lib/speculation/types";
import type { StateLocation } from "@/types/location";

type StatePath = { key: string; d: string };

function listStatePaths(): StatePath[] {
  const paths = NIGERIA_STATE_PATHS as
    | StatePath[]
    | Record<string, string | StatePath>;
  if (Array.isArray(paths)) {
    return paths.flatMap((path) =>
      path && typeof path.d === "string" ? [{ key: path.key, d: path.d }] : []
    );
  }
  return Object.entries(paths).flatMap(([key, value]) => {
    if (typeof value === "string") return [{ key, d: value }];
    if (value && typeof value.d === "string") {
      return [{ key: value.key || key, d: value.d }];
    }
    return [];
  });
}

function centroidFromPath(d: string): { x: number; y: number } | null {
  const nums = d.match(/-?\d*\.?\d+/g)?.map(Number) ?? [];
  if (nums.length < 2) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i + 1 < nums.length; i += 2) {
    const x = nums[i];
    const y = nums[i + 1];
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  if (!Number.isFinite(minX)) return null;
  return { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
}

type Props = {
  aggregate: NationalAggregate;
  states: StateLocation[];
  winnerParty?: string | null;
  winnerShare?: number | null;
  mapImageSrc?: string | null;
  className?: string;
};

const SpeculationShareMapPreview = forwardRef<HTMLDivElement, Props>(
  function SpeculationShareMapPreview(
    { aggregate, states, winnerParty, winnerShare, mapImageSrc, className = "" },
    ref
  ) {
    const paths = useMemo(() => listStatePaths(), []);
    const nameById = useMemo(
      () => new Map(states.map((s) => [s.id, s.name])),
      [states]
    );
    const winner = winnerParty ?? aggregate.leader?.party ?? null;
    const share = winnerShare ?? aggregate.leader?.share ?? null;

    const legend = useMemo(() => {
      const present = new Set<string>();
      for (const outcome of Object.values(aggregate.outcomes)) {
        if (outcome?.winner) present.add(outcome.winner);
      }
      const ordered = [
        ...aggregate.parties.filter((p) => present.has(p)),
        ...(present.has("others") ? ["others"] : []),
      ];
      return ordered;
    }, [aggregate]);

    return (
      <div
        ref={ref}
        className={`overflow-hidden rounded-xl border border-border-subtle bg-white ${className}`}
      >
        <div className="relative bg-slate-100">
          {mapImageSrc ? (
            // eslint-disable-next-line @next/next/no-img-element -- canvas data URL
            <img src={mapImageSrc} alt="Scenario map" className="block h-full w-full object-cover" />
          ) : (
            <svg
              viewBox={NIGERIA_VIEW_BOX}
              className="block h-auto w-full"
              role="img"
              aria-label="Scenario map preview"
            >
              <rect x="0" y="0" width="200" height="200" fill="#f1f5f9" />
              {paths.map(({ key, d }) => {
                const outcome = aggregate.outcomes[key];
                const fill = outcome?.winner ? colorForParty(outcome.winner) : "#e2e8f0";
                return (
                  <path key={key} d={d} fill={fill} stroke="#ffffff" strokeWidth={0.6} />
                );
              })}
              {paths.map(({ key, d }) => {
                const c = centroidFromPath(d);
                if (!c) return null;
                const name = nameById.get(key) ?? key.replace("NG-", "");
                const label = name.length > 10 ? name.slice(0, 8) + "…" : name;
                return (
                  <text
                    key={`${key}-label`}
                    x={c.x}
                    y={c.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="4.1"
                    fontWeight="700"
                    fill="#0f172a"
                    stroke="#ffffff"
                    strokeWidth="0.9"
                    paintOrder="stroke"
                  >
                    {label}
                  </text>
                );
              })}
            </svg>
          )}
        </div>

        <div className="border-t border-border-subtle bg-white px-3 py-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p data-share-winner-label className="text-[10px] font-bold uppercase tracking-wide text-text-muted">
                Scenario winner
              </p>
              {winner ? (
                <p data-share-winner-value className="mt-0.5 text-sm font-extrabold" style={{ color: colorForParty(winner) }}>
                  {winner}{share != null ? <span className="ml-1 text-xs font-semibold text-text-muted">({share.toFixed(1)}%)</span> : null}
                </p>
              ) : (
                <p data-share-winner-value className="mt-0.5 text-sm text-text-muted">No winner yet</p>
              )}
              {legend.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                  {legend.map((party) => (
                    <span key={party} data-share-legend-item className="inline-flex items-center gap-1 text-[10px] font-semibold text-text-secondary">
                      <span data-share-legend-swatch className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: colorForParty(party) }} />
                      {partyLabel(party)}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- data/export friendly */}
              <img src="/logo.jpeg" alt="NaijaAtlas" className="h-8 w-8 rounded-md border border-emerald-600/25 object-cover" />
              <span className="text-xs font-extrabold tracking-tight text-primary">NaijaAtlas</span>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

export default SpeculationShareMapPreview;

/** Rasterize the share-map preview so Copy can place the picture on the clipboard. */
export async function shareMapToPngBlob(root: HTMLElement): Promise<Blob> {
  const svg = root.querySelector("svg");
  if (!svg) throw new Error("Map image is not ready to copy.");

  const width = 1200;
  const mapHeight = 900;
  const footerHeight = 180;
  const height = mapHeight + footerHeight;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not draw the map image.");

  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, width, mapHeight);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, mapHeight, width, footerHeight);
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, mapHeight);
  ctx.lineTo(width, mapHeight);
  ctx.stroke();

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(mapHeight));
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  const xml = new XMLSerializer().serializeToString(clone);
  const href = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
  const mapImg = await loadUrl(href, true);
  ctx.drawImage(mapImg, 0, 0, width, mapHeight);

  // Footer: winner + legend + brand
  const winnerLabel = root.querySelector("[data-share-winner-label]")?.textContent?.trim() || "Scenario winner";
  const winnerValue = root.querySelector("[data-share-winner-value]")?.textContent?.trim() || "No winner yet";
  const winnerColor = (root.querySelector("[data-share-winner-value]") as HTMLElement | null)?.style?.color || "#0f172a";

  ctx.fillStyle = "#64748b";
  ctx.font = "700 22px Inter, system-ui, -apple-system, sans-serif";
  ctx.fillText(winnerLabel.toUpperCase(), 40, mapHeight + 48);

  ctx.fillStyle = winnerColor;
  ctx.font = "800 40px Inter, system-ui, -apple-system, sans-serif";
  ctx.fillText(winnerValue, 40, mapHeight + 96);

  // legend
  const legendItems = Array.from(root.querySelectorAll("[data-share-legend-item]")).slice(0, 8);
  let lx = 40;
  const ly = mapHeight + 140;
  ctx.font = "600 20px Inter, system-ui, -apple-system, sans-serif";
  for (const item of legendItems) {
    const name = item.textContent?.trim() || "";
    const swatch = item.querySelector("[data-share-legend-swatch]") as HTMLElement | null;
    const color = swatch?.style?.backgroundColor || "#94a3b8";
    ctx.fillStyle = color;
    ctx.fillRect(lx, ly - 16, 18, 18);
    ctx.fillStyle = "#334155";
    ctx.fillText(name, lx + 26, ly);
    lx += 26 + ctx.measureText(name).width + 24;
    if (lx > width - 280) break;
  }

  // logo / brand
  try {
    const logo = await loadStaticImage("/logo.jpeg");
    const logoSize = 72;
    const logoX = width - 260;
    const logoY = mapHeight + 54;
    // rounded clip
    roundRect(ctx, logoX, logoY, logoSize, logoSize, 14);
    ctx.save();
    ctx.clip();
    ctx.drawImage(logo, logoX, logoY, logoSize, logoSize);
    ctx.restore();
    ctx.strokeStyle = "rgba(5,150,105,0.25)";
    ctx.lineWidth = 2;
    roundRect(ctx, logoX, logoY, logoSize, logoSize, 14);
    ctx.stroke();

    ctx.fillStyle = "#126638";
    ctx.font = "800 34px Inter, system-ui, -apple-system, sans-serif";
    ctx.fillText("NaijaAtlas", logoX + logoSize + 16, logoY + 48);
  } catch {
    ctx.fillStyle = "#126638";
    ctx.font = "800 34px Inter, system-ui, -apple-system, sans-serif";
    ctx.fillText("NaijaAtlas", width - 220, mapHeight + 100);
  }

  const out = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!out) throw new Error("Could not create the map image.");
  return out;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadStaticImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load image"));
    img.src = src;
  });
}

function loadUrl(href: string, revoke: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (revoke) URL.revokeObjectURL(href);
      resolve(img);
    };
    img.onerror = () => {
      if (revoke) URL.revokeObjectURL(href);
      reject(new Error("Could not draw the map image."));
    };
    img.src = href;
  });
}
