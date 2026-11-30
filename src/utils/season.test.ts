import { describe, expect, it } from "vitest";
import { seasonOf } from "@/utils/season";

const JULY = new Date(Date.UTC(2026, 6, 15));
const APRIL = new Date(Date.UTC(2026, 3, 15));
const JANUARY = new Date(Date.UTC(2026, 0, 15));
const OCTOBER = new Date(Date.UTC(2026, 9, 15));

describe("сезон места", () => {
  it("считается по месяцу в северном полушарии", () => {
    expect(seasonOf(50, JANUARY)).toBe("winter");
    expect(seasonOf(50, APRIL)).toBe("warming");
    expect(seasonOf(50, JULY)).toBe("summer");
    expect(seasonOf(50, OCTOBER)).toBe("cooling");
  });

  it("переворачивается в южном полушарии", () => {
    expect(seasonOf(-33, JULY)).toBe("winter");
    expect(seasonOf(-33, JANUARY)).toBe("summer");
  });
});
