import { PASSABILITY, type Passability } from "@/lib/passability";

const STYLES: Record<Passability, string> = {
  blocked: "bg-red-50 text-red-800",
  narrow: "bg-amber-50 text-amber-900",
};

export function PassabilityBadge({ value }: { value: Passability }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-medium ${STYLES[value]}`}>
      <span aria-hidden="true">{value === "blocked" ? "⛔" : "⚠️"}</span>
      {PASSABILITY[value].label}
    </span>
  );
}
