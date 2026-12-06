const BLOCKED = [
  "fuck",
  "shit",
  "bitch",
  "asshole",
  "nigger",
  "nigga",
  "bastard",
  "cunt",
  "whore",
];

export function containsProfanity(name: string): boolean {
  const n = name.toLowerCase().replace(/[^a-z0-9' -]/gi, "");
  return BLOCKED.some((w) => n.includes(w));
}