// Can someone in a wheelchair get past the obstacle? Optional, so a report still takes three taps.
export const PASSABILITY = {
  blocked: { label: "Geçilemiyor", description: "Tekerlekli sandalye hiç geçemez" },
  narrow: { label: "Zor geçiliyor", description: "Dikkatle ya da yardımla geçilebilir" },
} as const;

export type Passability = keyof typeof PASSABILITY;

export const PASSABILITY_CODES = Object.keys(PASSABILITY) as [Passability, ...Passability[]];
