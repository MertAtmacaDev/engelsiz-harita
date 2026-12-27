import { describe, expect, it } from "vitest";
import { distanceMeters, formatDistance } from "./distance";

describe("distanceMeters", () => {
  it("matches a known distance", () => {
    // Ankara to İstanbul is about 350 km in a straight line
    const km = distanceMeters({ lat: 39.9208, lng: 32.8541 }, { lat: 41.0082, lng: 28.9784 }) / 1000;
    expect(km).toBeGreaterThan(345);
    expect(km).toBeLessThan(355);
  });

  it("is exact enough for a street", () => {
    // 0.0009 degrees of latitude is about 100 m
    expect(distanceMeters({ lat: 39.92, lng: 32.85 }, { lat: 39.9209, lng: 32.85 })).toBeCloseTo(100, 0);
    expect(distanceMeters({ lat: 39.92, lng: 32.85 }, { lat: 39.92, lng: 32.85 })).toBe(0);
  });
});

describe("formatDistance", () => {
  it("does not pretend to be more exact than GPS", () => {
    expect(formatDistance(3)).toBe("10 m");
    expect(formatDistance(184)).toBe("180 m");
    expect(formatDistance(1540)).toBe("1,5 km");
    expect(formatDistance(23_400)).toBe("23 km");
  });
});
