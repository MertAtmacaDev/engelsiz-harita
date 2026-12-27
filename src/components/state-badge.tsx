import type { ObstacleState } from "@/lib/obstacle-rules";

const STATES: Record<ObstacleState, { label: string; className: string }> = {
  active: { label: "Haritada", className: "bg-emerald-50 text-emerald-800" },
  faded: { label: "Haritada, doğrulama bekliyor", className: "bg-amber-50 text-amber-900" },
  expired: { label: "Süresi doldu", className: "bg-zinc-100 text-zinc-700" },
  resolved: { label: "Kaldırıldı", className: "bg-blue-50 text-blue-800" },
  hidden: { label: "İnceleme için gizlendi", className: "bg-red-50 text-red-800" },
};

export function StateBadge({ state }: { state: ObstacleState }) {
  const { label, className } = STATES[state];
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-sm font-medium ${className}`}>{label}</span>;
}
