export const SAVE_KINDS = [
  "cultural",
  "travel",
  "resources",
  "place",
  "other",
] as const;
export type SaveKind = (typeof SAVE_KINDS)[number];