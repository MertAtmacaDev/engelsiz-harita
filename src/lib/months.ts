// Months are calendar months in Turkey, which is UTC+3 all year
const TURKEY_OFFSET = "+03:00";

export const MONTH_PATTERN = /^20\d{2}-(0[1-9]|1[0-2])$/;

export function monthRange(month: string): { from: Date; to: Date } {
  const [year, number] = month.split("-").map(Number);
  const next = number === 12 ? `${year + 1}-01` : `${year}-${String(number + 1).padStart(2, "0")}`;
  return { from: new Date(`${month}-01T00:00:00${TURKEY_OFFSET}`), to: new Date(`${next}-01T00:00:00${TURKEY_OFFSET}`) };
}

export function monthOf(date: Date): string {
  return new Date(date.getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 7);
}

export function monthLabel(month: string): string {
  return new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric", timeZone: "Europe/Istanbul" }).format(
    new Date(`${month}-15T12:00:00Z`),
  );
}

// The given month and the ones before it, newest first
export function recentMonths(from: string, count: number): string[] {
  const [year, month] = from.split("-").map(Number);
  return Array.from({ length: count }, (_, index) => new Date(Date.UTC(year, month - 1 - index, 1)).toISOString().slice(0, 7));
}
