import { describe, expect, it } from "vitest";
import { coarsenedLatestCity } from "@/middleware/coarsenLatestCity";

describe("coarsenedLatestCity", () => {
  it("старую cookie с точкой GPS переписывает огрублённой, остальные поля сохраняет", () => {
    const raw = JSON.stringify({
      lat: 55.7176832,
      lon: 21.1349215,
      cityLabel: "Клайпеда",
      country: "Литва",
    });
    expect(JSON.parse(coarsenedLatestCity(raw) ?? "null")).toEqual({
      lat: 55.72,
      lon: 21.13,
      cityLabel: "Клайпеда",
      country: "Литва",
    });
  });

  it("город из поиска и уже огрублённую точку не трогает", () => {
    expect(
      coarsenedLatestCity(JSON.stringify({ lat: "50.45466", lon: "30.5238" })),
    ).toBeNull();
    expect(
      coarsenedLatestCity(JSON.stringify({ lat: 55.72, lon: 21.13 })),
    ).toBeNull();
  });

  it("сломанную cookie не чинит и не роняет", () => {
    expect(coarsenedLatestCity(undefined)).toBeNull();
    expect(coarsenedLatestCity("{")).toBeNull();
    expect(coarsenedLatestCity("null")).toBeNull();
    expect(coarsenedLatestCity(JSON.stringify({ lat: null }))).toBeNull();
  });
});
