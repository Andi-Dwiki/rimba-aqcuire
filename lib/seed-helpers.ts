/** Tiny helpers shared by the seed script (kept free of React imports). */
export { ALL_TILES } from "./board";

export function parseLabelSafe(label: string): { col: number; row: string } {
  const match = /^(\d{1,2})([A-J])$/.exec(label);
  if (!match) throw new Error(`Invalid tile label: ${label}`);
  return { col: Number(match[1]), row: match[2] };
}
