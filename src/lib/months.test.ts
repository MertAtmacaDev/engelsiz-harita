import { describe, expect, it } from "vitest";
import { MONTH_PATTERN, monthLabel, monthOf, monthRange, recentMonths } from "./months";

describe("months", () => {
  it("start and end at midnight in Turkey", () => {
    const { from, to } = monthRange("2026-12");
    expect(from.toISOString()).toBe("2026-11-30T21:00:00.000Z");
    expect(to.toISOString()).toBe("2026-12-31T21:00:00.000Z");
  });

  it("belong to the Turkish calendar day", () => {
    expect(monthOf(new Date("2026-12-31T20:59:00Z"))).toBe("2026-12");
    expect(monthOf(new Date("2026-12-31T21:00:00Z"))).toBe("2027-01");
  });

  it("are listed back over the new year", () => {
    expect(recentMonths("2027-01", 3)).toEqual(["2027-01", "2026-12", "2026-11"]);
  });

  it("have Turkish names and a strict format", () => {
    expect(monthLabel("2026-12")).toBe("Aralık 2026");
    expect(MONTH_PATTERN.test("2026-13")).toBe(false);
    expect(MONTH_PATTERN.test("2026-1")).toBe(false);
  });
});
