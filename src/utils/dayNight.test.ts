import { describe, expect, it } from "vitest";
import {
  ANCHOR_RADIUS_MINUTES,
  isNightForDay,
  isNightForDayAtHour,
  resolveIsNight,
} from "@/utils/dayNight";
import { solarBounds } from "@/utils/solar";
import type { DailyWeatherForecastData } from "@/types/forecast";

const KYIV_OFFSET = 10800;
const KYIV = { lat: 50.4501, lon: 30.5234 };
const KHARKIV = { lat: 49.9935, lon: 36.2304 };
const FAR_EAST = { lat: 50.0, lon: 45.0 };
const SVALBARD = { lat: 78.22, lon: 15.63 };

const atLocalMinute = (minuteOfDay: number, offsetSeconds: number): number =>
  Date.UTC(2026, 5, 21) + (minuteOfDay * 60 - offsetSeconds) * 1000;

const day = (patch: Partial<DailyWeatherForecastData>) =>
  ({
    date: "2026-06-21",
    lat: KYIV.lat,
    lon: KYIV.lon,
    timezone: "Europe/Kyiv",
    utcOffsetSeconds: KYIV_OFFSET,
    ...patch,
  }) as DailyWeatherForecastData;

describe("resolveIsNight", () => {
  it("полдень — день, полночь — ночь", () => {
    const input = { ...KYIV, timezone: "Europe/Kyiv", utcOffsetSeconds: KYIV_OFFSET };
    expect(resolveIsNight({ ...input, nowMs: atLocalMinute(12 * 60, KYIV_OFFSET) })).toBe(false);
    expect(resolveIsNight({ ...input, nowMs: atLocalMinute(0, KYIV_OFFSET) })).toBe(true);
  });

  it("без смещения города отвечает днём, а не гадает", () => {
    expect(resolveIsNight({ ...KYIV, timezone: "Europe/Kyiv" })).toBe(false);
    expect(
      resolveIsNight({ lat: NaN, lon: NaN, timezone: "Europe/Kyiv", utcOffsetSeconds: KYIV_OFFSET }),
    ).toBe(false);
  });

  it("город ближе порога к Киеву берёт киевскую опору, а не своё солнце", () => {
    const own = solarBounds(KHARKIV.lat, KHARKIV.lon, "2026-06-21", KYIV_OFFSET);
    const anchor = solarBounds(KYIV.lat, KYIV.lon, "2026-06-21", KYIV_OFFSET);
    if (own.kind !== "normal" || anchor.kind !== "normal") throw new Error("ожидались обычные сутки");

    const delta = Math.max(
      Math.abs(own.sunriseMin - anchor.sunriseMin),
      Math.abs(own.sunsetMin - anchor.sunsetMin),
    );
    expect(delta).toBeLessThanOrEqual(ANCHOR_RADIUS_MINUTES);

    const between = (own.sunriseMin + anchor.sunriseMin) / 2;
    expect(
      resolveIsNight({
        ...KHARKIV,
        timezone: "Europe/Kyiv",
        utcOffsetSeconds: KYIV_OFFSET,
        nowMs: atLocalMinute(between, KYIV_OFFSET),
      }),
    ).toBe(true);
  });

  it("город дальше порога показывает своё солнце", () => {
    const own = solarBounds(FAR_EAST.lat, FAR_EAST.lon, "2026-06-21", KYIV_OFFSET);
    const anchor = solarBounds(KYIV.lat, KYIV.lon, "2026-06-21", KYIV_OFFSET);
    if (own.kind !== "normal" || anchor.kind !== "normal") throw new Error("ожидались обычные сутки");

    const delta = Math.max(
      Math.abs(own.sunriseMin - anchor.sunriseMin),
      Math.abs(own.sunsetMin - anchor.sunsetMin),
    );
    expect(delta).toBeGreaterThan(ANCHOR_RADIUS_MINUTES);

    const between = (own.sunriseMin + anchor.sunriseMin) / 2;
    expect(
      resolveIsNight({
        ...FAR_EAST,
        timezone: "Europe/Kyiv",
        utcOffsetSeconds: KYIV_OFFSET,
        nowMs: atLocalMinute(between, KYIV_OFFSET),
      }),
    ).toBe(false);
  });

  it("чужой часовой пояс якоря не имеет и живёт по своему солнцу", () => {
    const own = solarBounds(FAR_EAST.lat, FAR_EAST.lon, "2026-06-21", KYIV_OFFSET);
    if (own.kind !== "normal") throw new Error("ожидались обычные сутки");
    expect(
      resolveIsNight({
        ...FAR_EAST,
        timezone: "Europe/Warsaw",
        utcOffsetSeconds: KYIV_OFFSET,
        nowMs: atLocalMinute(own.sunriseMin + 30, KYIV_OFFSET),
      }),
    ).toBe(false);
  });

  it("полярный день и полярная ночь не зависят от часа", () => {
    const polarDay = {
      ...SVALBARD,
      utcOffsetSeconds: 7200,
      nowMs: Date.UTC(2026, 5, 21, 0, 0, 0),
    };
    expect(resolveIsNight(polarDay)).toBe(false);

    const polarNight = {
      ...SVALBARD,
      utcOffsetSeconds: 3600,
      nowMs: Date.UTC(2026, 11, 21, 12, 0, 0),
    };
    expect(resolveIsNight(polarNight)).toBe(true);
  });
});

describe("isNightForDay", () => {
  it("без дня отвечает днём", () => {
    expect(isNightForDay(undefined)).toBe(false);
  });

  it("берёт координаты и смещение из дня прогноза", () => {
    expect(isNightForDay(day({}), atLocalMinute(12 * 60, KYIV_OFFSET))).toBe(false);
    expect(isNightForDay(day({}), atLocalMinute(0, KYIV_OFFSET))).toBe(true);
  });
});

describe("isNightForDayAtHour", () => {
  it("час считается по местным суткам города, а не по текущему времени", () => {
    expect(isNightForDayAtHour(day({}), 12)).toBe(false);
    expect(isNightForDayAtHour(day({}), 0)).toBe(true);
    expect(isNightForDayAtHour(undefined, 12)).toBe(false);
  });

  it("зимой тот же час города оказывается ночью", () => {
    const winter = day({ date: "2026-12-21", utcOffsetSeconds: 7200 });
    expect(isNightForDayAtHour(winter, 17)).toBe(true);
    expect(isNightForDayAtHour(day({}), 17)).toBe(false);
  });
});
