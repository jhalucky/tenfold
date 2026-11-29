export const PALETTE_IDS = [
  "classic",
  "iron-man",
  "spider-man",
  "thor",
  "marvel",
  "krrish",
  "blackwoman",
  "barbie",
] as const;

export type PaletteId = (typeof PALETTE_IDS)[number];

export const PALETTE_MESSAGE_KEYS: Record<PaletteId, string> = {
  classic: "classic",
  "iron-man": "ironMan",
  "spider-man": "spiderMan",
  thor: "thor",
  marvel: "marvel",
  krrish: "krrish",
  blackwoman: "blackwoman",
  barbie: "barbie",
};

export const PALETTE_SWATCHES: Record<PaletteId, [string, string, string]> = {
  classic: ["#111111", "#ffffff", "#737373"],
  "iron-man": ["#8B1E1E", "#D4A017", "#1A0F0A"],
  "spider-man": ["#C41E3A", "#1E3A8A", "#F4F4F5"],
  thor: ["#1E3A5F", "#C9A227", "#C0C7D1"],
  marvel: ["#E62429", "#F4C10F", "#1A1A1A"],
  krrish: ["#14532D", "#052E16", "#A3E635"],
  blackwoman: ["#1C1210", "#C4A574", "#7A3E2E"],
  barbie: ["#E0218A", "#FFE4F1", "#7A1048"],
};

export function isPaletteId(value: string | null | undefined): value is PaletteId {
  return PALETTE_IDS.includes(value as PaletteId);
}
