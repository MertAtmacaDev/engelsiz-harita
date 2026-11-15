// Single source of truth for obstacle types: database enum, UI labels, map icons and expiry rules.
// Every type has its own symbol, so the map never relies on color alone.
export const OBSTACLE_TYPES = {
  parked_vehicle: {
    label: "Kaldırıma park etmiş araç",
    shortLabel: "Park etmiş araç",
    icon: "🚗",
    color: "#b42318",
    isTemporary: true,
  },
  construction: {
    label: "İnşaat / kazı",
    shortLabel: "İnşaat / kazı",
    icon: "🚧",
    color: "#b54708",
    isTemporary: true,
  },
  no_ramp: {
    label: "Rampa yok",
    shortLabel: "Rampa yok",
    icon: "♿",
    color: "#1d4ed8",
    isTemporary: false,
  },
  broken_pavement: {
    label: "Bozuk / çökmüş kaldırım",
    shortLabel: "Bozuk kaldırım",
    icon: "🕳️",
    color: "#5b21b6",
    isTemporary: false,
  },
  pole_sign: {
    label: "Direk, tabela, saksı vb.",
    shortLabel: "Direk / tabela",
    icon: "🪧",
    color: "#0f766e",
    isTemporary: false,
  },
  stairs: {
    label: "Merdiven / yüksek basamak",
    shortLabel: "Merdiven / basamak",
    icon: "🪜",
    color: "#9d174d",
    isTemporary: false,
  },
  other: {
    label: "Diğer",
    shortLabel: "Diğer",
    icon: "❗",
    color: "#374151",
    isTemporary: false,
  },
} as const satisfies Record<
  string,
  { label: string; shortLabel: string; icon: string; color: string; isTemporary: boolean }
>;

export type ObstacleType = keyof typeof OBSTACLE_TYPES;

export const OBSTACLE_TYPE_CODES = Object.keys(OBSTACLE_TYPES) as [
  ObstacleType,
  ...ObstacleType[],
];
