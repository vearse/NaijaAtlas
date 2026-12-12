"use client";

export type CreateShortLinkResult =
  | { ok: true; url: string; code: string }
  | { ok: false; error: string };

/** Create a signed-in short link via POST /api/links. */
export async function createShortLinkClient(
  path: string,
  label?: string | null
): Promise<CreateShortLinkResult> {
  const res = await fetch("/api/links", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path, label: label ?? null }),
  });
  const data = (await res.json()) as {
    error?: string;
    link?: { code: string };
  };
  if (!res.ok || !data.link?.code) {
    return { ok: false, error: data.error ?? "Could not create short link." };
  }
  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  return {
    ok: true,
    code: data.link.code,
    url: `${origin}/s/${data.link.code}`,
  };
}