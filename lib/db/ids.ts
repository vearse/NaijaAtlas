import { customAlphabet } from "nanoid";

const alphabet = "0123456789abcdefghijklmnopqrstuvwxyz";
const shortCode = customAlphabet(alphabet, 8);
const rowId = customAlphabet(alphabet, 24);

export function newId(prefix: string): string {
  return `${prefix}_${rowId()}`;
}

export function newShortCode(): string {
  return shortCode();
}
