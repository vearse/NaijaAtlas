"use client";

import { forwardRef, useEffect, useRef } from "react";
import { NIGERIA_STATE_PATHS, NIGERIA_VIEW_BOX } from "@/data/geo/hubThumbs";
import { createShortLinkClient } from "@/lib/links/createShortLinkClient";
import { colorForParty } from "@/lib/speculation/constants";
import type { NationalAggregate } from "@/lib/speculation/types";

type StatePath = { key: string; d: string };

/** Hub thumbs are `{ key, d }[]`. Older dumps used a state-id → path record. */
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

type Props = {
  aggregate: NationalAggregate;
  /** Optional live map canvas capture (preferred when available). */
  mapImageSrc?: string | null;
  className?: string;
};

const SpeculationShareMapPreview = forwardRef<HTMLDivElement, Props>(
  function SpeculationShareMapPreview(
    { aggregate, mapImageSrc, className = "" },
    ref
  ) {
    const localRef = useRef<HTMLDivElement | null>(null);
    const winnerForState = (stateId: string) =>
      aggregate.outcomes[stateId]?.winner ?? null;

    useEffect(() => {
      const root = localRef.current;
      const dialog = root?.closest("[role='dialog']");
      if (!root || !dialog) return;

      const onClick = (event: MouseEvent) => {
        const target = event.target;
        if (!(target instanceof Element)) return;
        const button = target.closest("button");
        if (!(button instanceof HTMLButtonElement) || !dialog.contains(button)) {
          return;
        }
        if (button.textContent?.trim() !== "Copy link") return;
        event.preventDefault();
        event.stopPropagation();

        const input = dialog.querySelector<HTMLInputElement>(
          "input[aria-label='Scenario link']"
        );
        const longUrl = input?.value ?? "";
        const signedIn = ![...dialog.querySelectorAll("button")].some((item) =>
          item.textContent?.trim().startsWith("Shorten")
        );
        const textPromise = shareTextBlob(longUrl, signedIn, input);
        const imagePromise = shareMapToPngBlob(root);
        button.textContent = "Copying…";
        const write = navigator.clipboard.write([
          new ClipboardItem({
            "text/plain": textPromise,
            "image/png": imagePromise,
          }),
        ]);
        void write.then(
          () => {
            button.textContent = "Copied";
          },
          (error: unknown) => {
            button.textContent = "Copy link";
            const message =
              error instanceof Error ? error.message : "Could not copy.";
            const note = dialog.querySelector<HTMLElement>(
              "[data-share-copy-error]"
            );
            if (note) note.textContent = message;
          }
        );
      };

      dialog.addEventListener("click", onClick, true);
      return () => dialog.removeEventListener("click", onClick, true);
    }, []);

    return (
      <div
        ref={(node) => {
          localRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        className={`relative overflow-hidden rounded-xl border border-border-subtle bg-slate-100 ${className}`}
      >
        {mapImageSrc ? (
          // eslint-disable-next-line @next/next/no-img-element -- canvas data URL
          <img
            src={mapImageSrc}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : (
          <svg
            viewBox={NIGERIA_VIEW_BOX}
            className="block h-full w-full"
            role="img"
            aria-label="Scenario map preview"
          >
            {listStatePaths().map(({ key, d }) => {
              const winner = winnerForState(key);
              const fill = winner ? colorForParty(winner) : "#e2e8f0";
              return (
                <path
                  key={key}
                  d={d}
                  fill={fill}
                  stroke="#ffffff"
                  strokeWidth={0.6}
                />
              );
            })}
          </svg>
        )}
        <p
          data-share-copy-error
          className="empty:hidden px-3 pb-2 text-xs text-rose-700"
        />
      </div>
    );
  }
);

export default SpeculationShareMapPreview;

async function shareTextBlob(
  longUrl: string,
  signedIn: boolean,
  input: HTMLInputElement | null
): Promise<Blob> {
  let text = longUrl;
  if (signedIn && text) {
    const result = await createShortLinkClient(text, "Election speculation");
    if (!result.ok) throw new Error(result.error);
    text = result.url;
    if (input) input.value = text;
  }
  return new Blob([text], { type: "text/plain" });
}

/** Rasterize the share-map preview so Copy can place the picture on the clipboard. */
export async function shareMapToPngBlob(root: HTMLElement): Promise<Blob> {
  const svg = root.querySelector("svg");
  const image = root.querySelector("img");
  const box = root.getBoundingClientRect();
  const width = Math.max(2, Math.round((box.width || 640) * 2));
  const height = Math.max(2, Math.round((box.height || 480) * 2));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not draw the map image.");
  ctx.fillStyle = "#f1f5f9";
  ctx.fillRect(0, 0, width, height);

  const source = svg
    ? await loadSvgImage(svg, width, height)
    : image
      ? await loadHtmlImage(image)
      : null;
  if (!source) throw new Error("Map image is not ready to copy.");
  ctx.drawImage(source, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png")
  );
  if (!blob) throw new Error("Could not create the map image.");
  return blob;
}

function loadSvgImage(
  svg: SVGSVGElement,
  width: number,
  height: number
): Promise<HTMLImageElement> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  const xml = new XMLSerializer().serializeToString(clone);
  const href = URL.createObjectURL(
    new Blob([xml], { type: "image/svg+xml;charset=utf-8" })
  );
  return loadUrl(href, true);
}

function loadHtmlImage(image: HTMLImageElement): Promise<HTMLImageElement> {
  if (image.src.startsWith("data:") || image.src.startsWith("blob:")) {
    return loadUrl(image.src, false);
  }
  return loadUrl(image.src, false);
}

function loadUrl(href: string, revoke: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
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