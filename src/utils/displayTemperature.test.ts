import { describe, expect, it } from "vitest";
import {
  roundTemperature,
  shownDayMax,
  shownDayMin,
  shownTemperature,
  temperatureRounding,
} from "@/utils/displayTemperature";

const JULY = new Date(Date.UTC(2026, 6, 15));
const APRIL = new Date(Date.UTC(2026, 3, 15));
const JANUARY = new Date(Date.UTC(2026, 0, 15));
const OCTOBER = new Date(Date.UTC(2026, 9, 15));
const KLAIPEDA = 55.7;
const SYDNEY = -33.9;

describe("направление округления температуры", () => {
  it("летним днём — вверх", () => {
    expect(temperatureRounding({ latitude: KLAIPEDA, at: JULY, isNight: false })).toBe("up");
  });

  it("зимней ночью — вниз", () => {
    expect(temperatureRounding({ latitude: KLAIPEDA, at: JANUARY, isNight: true })).toBe("down");
  });

  it("летней ночью и зимним днём — до ближайшего", () => {
    expect(temperatureRounding({ latitude: KLAIPEDA, at: JULY, isNight: true })).toBe("nearest");
    expect(temperatureRounding({ latitude: KLAIPEDA, at: JANUARY, isNight: false })).toBe("nearest");
  });

  it("в переходные сезоны — до ближайшего в любое время суток", () => {
    for (const at of [APRIL, OCTOBER]) {
      expect(temperatureRounding({ latitude: KLAIPEDA, at, isNight: false })).toBe("nearest");
      expect(temperatureRounding({ latitude: KLAIPEDA, at, isNight: true })).toBe("nearest");
    }
  });

  it("в южном полушарии сезон переворачивается", () => {
    expect(temperatureRounding({ latitude: SYDNEY, at: JANUARY, isNight: false })).toBe("up");
    expect(temperatureRounding({ latitude: SYDNEY, at: JULY, isNight: true })).toBe("down");
  });

  it("без широты — до ближайшего", () => {
    expect(temperatureRounding({ latitude: undefined, at: JULY, isNight: false })).toBe("nearest");
    expect(temperatureRounding({ latitude: Number.NaN, at: JANUARY, isNight: true })).toBe("nearest");
  });
});

describe("показанное число", () => {
  it("летним днём 21,1 становится 22", () => {
    expect(shownTemperature(21.1, { latitude: KLAIPEDA, at: JULY, isNight: false })).toBe(22);
  });

  it("зимней ночью −0,2 становится −1, а 0,9 — 0", () => {
    const night = { latitude: KLAIPEDA, at: JANUARY, isNight: true };
    expect(shownTemperature(-0.2, night)).toBe(-1);
    expect(shownTemperature(0.9, night)).toBe(0);
  });

  it("до ближайшего: 21,4 → 21, 21,6 → 22, −3,6 → −4", () => {
    const spring = { latitude: KLAIPEDA, at: APRIL, isNight: false };
    expect(shownTemperature(21.4, spring)).toBe(21);
    expect(shownTemperature(21.6, spring)).toBe(22);
    expect(shownTemperature(-3.6, spring)).toBe(-4);
  });

  it("никогда не показывает минус ноль", () => {
    expect(Object.is(roundTemperature(-0.4, "up"), 0)).toBe(true);
    expect(Object.is(roundTemperature(-0.4, "nearest"), 0)).toBe(true);
  });

  it("максимум дня считается дневным, минимум — ночным", () => {
    expect(shownDayMax(24.2, KLAIPEDA, "2026-07-15")).toBe(25);
    expect(shownDayMin(14.8, KLAIPEDA, "2026-07-15")).toBe(15);
    expect(shownDayMax(-2.4, KLAIPEDA, "2026-01-15")).toBe(-2);
    expect(shownDayMin(-7.2, KLAIPEDA, "2026-01-15")).toBe(-8);
  });
});
