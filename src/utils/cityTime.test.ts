import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getCityClock,
  getCityClockFromDay,
  getCityClockFromWeather,
  getCityUtcOffsetSeconds,
} from "@/utils/cityTime";
import type { DailyWeatherForecastData, WeatherForecastData } from "@/types/forecast";

const KYIV_OFFSET = 10800;
const NEW_YORK_OFFSET = -14400;
const TOKYO_OFFSET = 32400;

const at = (iso: string) => vi.setSystemTime(new Date(iso));

afterEach(() => {
  vi.useRealTimers();
});

describe("getCityClock", () => {
  it("час и дата берутся из смещения чужого города", () => {
    vi.useFakeTimers();
    at("2026-06-21T09:00:00Z");

    expect(getCityClock(KYIV_OFFSET)).toEqual({ hour: 12, todayKey: "2026-06-21" });
    expect(getCityClock(NEW_YORK_OFFSET)).toEqual({ hour: 5, todayKey: "2026-06-21" });
    expect(getCityClock(TOKYO_OFFSET)).toEqual({ hour: 18, todayKey: "2026-06-21" });
  });

  it("у чужого города дата может быть не сегодняшней", () => {
    vi.useFakeTimers();
    at("2026-06-21T22:00:00Z");

    expect(getCityClock(TOKYO_OFFSET)).toEqual({ hour: 7, todayKey: "2026-06-22" });
    expect(getCityClock(KYIV_OFFSET)).toEqual({ hour: 1, todayKey: "2026-06-22" });
    expect(getCityClock(NEW_YORK_OFFSET)).toEqual({ hour: 18, todayKey: "2026-06-21" });
  });

  it("отрицательное смещение через полночь уводит дату назад", () => {
    vi.useFakeTimers();
    at("2026-06-21T02:00:00Z");

    expect(getCityClock(NEW_YORK_OFFSET)).toEqual({ hour: 22, todayKey: "2026-06-20" });
  });

  it("без смещения падает на локальное время машины, а не на UTC", () => {
    vi.useFakeTimers();
    at("2026-06-21T09:00:00Z");

    const local = new Date();
    expect(getCityClock(undefined).hour).toBe(local.getHours());
    expect(getCityClock(NaN).hour).toBe(local.getHours());
  });
});

describe("getCityUtcOffsetSeconds", () => {
  const weather = {
    "2026-06-21": { utcOffsetSeconds: TOKYO_OFFSET } as DailyWeatherForecastData,
  } as WeatherForecastData;

  it("берёт смещение из первого дня, у которого оно есть", () => {
    expect(getCityUtcOffsetSeconds(weather)).toBe(TOKYO_OFFSET);
  });

  it("на пустом прогнозе возвращает undefined, а не ноль", () => {
    expect(getCityUtcOffsetSeconds({} as WeatherForecastData)).toBeUndefined();
    expect(getCityUtcOffsetSeconds(undefined)).toBeUndefined();
    expect(
      getCityUtcOffsetSeconds({
        "2026-06-21": {} as DailyWeatherForecastData,
      } as WeatherForecastData),
    ).toBeUndefined();
  });

  it("часы города совпадают, из дня они взяты или из всего прогноза", () => {
    vi.useFakeTimers();
    at("2026-06-21T09:00:00Z");

    expect(getCityClockFromWeather(weather)).toEqual({ hour: 18, todayKey: "2026-06-21" });
    expect(getCityClockFromDay(weather["2026-06-21"])).toEqual({
      hour: 18,
      todayKey: "2026-06-21",
    });
  });
});
