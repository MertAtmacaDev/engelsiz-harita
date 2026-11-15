// Single source of truth for obstacle types: database enum, UI labels and expiry rules
export const OBSTACLE_TYPES = {
  parked_vehicle: { label: "Kaldırıma park etmiş araç", isTemporary: true },
  construction: { label: "İnşaat / kazı", isTemporary: true },
  no_ramp: { label: "Rampa yok", isTemporary: false },
  broken_pavement: { label: "Bozuk / çökmüş kaldırım", isTemporary: false },
  pole_sign: { label: "Direk, tabela, saksı vb.", isTemporary: false },
  stairs: { label: "Merdiven / yüksek basamak", isTemporary: false },
  other: { label: "Diğer", isTemporary: false },
} as const satisfies Record<string, { label: string; isTemporary: boolean }>;

export type ObstacleType = keyof typeof OBSTACLE_TYPES;

export const OBSTACLE_TYPE_CODES = Object.keys(OBSTACLE_TYPES) as [
  ObstacleType,
  ...ObstacleType[],
];
