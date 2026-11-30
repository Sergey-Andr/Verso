import { describe, expect, it } from "vitest";
import {
  coarsenPoint,
  fractionDigits,
  isSensorPoint,
  roundCoordinate,
} from "@/utils/coordinates";

describe("roundCoordinate", () => {
  it("оставляет два знака, около километра", () => {
    expect(roundCoordinate(55.7176832)).toBe(55.72);
    expect(roundCoordinate(-0.004)).toBe(-0);
    expect(roundCoordinate(21.134921)).toBe(21.13);
  });
});

describe("fractionDigits", () => {
  it("считает знаки по кратчайшей записи числа и строки", () => {
    expect(fractionDigits(55.7068)).toBe(4);
    expect(fractionDigits("50.45466")).toBe(5);
    expect(fractionDigits(55.71734123456789)).toBe(14);
    expect(fractionDigits(1e-7)).toBe(7);
    expect(fractionDigits(1.5e-7)).toBe(8);
    expect(fractionDigits(30)).toBe(0);
  });

  it("нечисло знаков не имеет", () => {
    expect(fractionDigits("abc")).toBe(0);
    expect(fractionDigits(Number.NaN)).toBe(0);
    expect(fractionDigits("")).toBe(0);
  });
});

describe("coarsenPoint", () => {
  it("показание датчика огрубляет до двух знаков обе координаты", () => {
    expect(
      coarsenPoint({ cityLabel: "Клайпеда", lat: 55.7176832, lon: 21.13 }),
    ).toEqual({ cityLabel: "Клайпеда", lat: 55.72, lon: 21.13 });
  });

  it("опубликованную точку города не трогает", () => {
    const geonames = { lat: 45.92375, lon: 6.86933 };
    const firstCity = { lat: 54.6872, lon: 25.2797 };
    const invite = { lat: 55.7, lon: 21.14 };
    expect(coarsenPoint(geonames)).toBe(geonames);
    expect(coarsenPoint(firstCity)).toBe(firstCity);
    expect(coarsenPoint(invite)).toBe(invite);
  });

  it("узнаёт точку датчика и в строках адреса", () => {
    expect(isSensorPoint({ lat: "55.7176832", lon: "21.1349215" })).toBe(true);
    expect(isSensorPoint({ lat: "50.45466", lon: "30.5238" })).toBe(false);
  });
});
