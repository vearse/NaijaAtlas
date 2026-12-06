/** First whitespace-separated token of a full name, trimmed. */
export function firstNameFromFullName(fullName: string): string {
  const token = fullName.trim().split(/\s+/)[0] ?? "";
  return token.slice(0, 40);
}

export function normalizePreferredName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").slice(0, 40);
}

/** Preferred name for signup: explicit prefer, else first word of full name. */
export function resolvePreferredName(
  fullName: string,
  preferredName?: string | null
): string {
  const preferred = preferredName ? normalizePreferredName(preferredName) : "";
  if (preferred) return preferred;
  const fallback = firstNameFromFullName(fullName);
  if (!fallback) {
    throw new Error("Full name is required to derive a preferred name");
  }
  return fallback;
}

export function isValidPreferredName(value: string): boolean {
  // Letters, marks, digits, spaces, hyphen, apostrophe — no @ or URLs.
  return /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .'-]{0,39}$/u.test(value);
}
