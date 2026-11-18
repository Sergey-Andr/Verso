import { describe, expect, it } from "vitest";
import {
  DailyWeatherForecastData,
  WeatherForecastData,
} from "@/types/forecast";
import { buildDayTalk } from "@/app/(pages)/Home/components/mobile/HeroStrip/dayTalk";
import uk from "@/locales/uk/translation.json";
import ru from "@/locales/ru/translation.json";
import en from "@/locales/en/translation.json";

type Shape = {
  code?: (h: number) => number;
  wind?: (h: number) => number;
  gust?: (h: number) => number;
};

const day = (date: string, shape: Shape = {}): DailyWeatherForecastData =>
  ({
    date,
    hourlyWeatherCode: Array.from({ length: 24 }, (_, h) =>
      (shape.code ?? (() => 3))(h),
    ),
    windSpeed: Array.from({ length: 24 }, (_, h) =>
      (shape.wind ?? (() => 8))(h),
    ),
    windGusts: Array.from({ length: 24 }, (_, h) =>
      (shape.gust ?? (() => 15))(h),
    ),
    isDay: Array.from({ length: 24 }, (_, h) => (h >= 8 && h < 17 ? 1 : 0)),
  }) as unknown as DailyWeatherForecastData;

const rain = () => 61;
const dry = () => 3;
const sunny = () => 0;

const week = (...days: DailyWeatherForecastData[]): WeatherForecastData =>
  Object.fromEntries(days.map((d) => [d.date, d]));

const keys = (w: WeatherForecastData, hour: number) =>
  buildDayTalk(w, "2026-11-18", hour).map((i) => i.key);

describe("buildDayTalk", () => {
  it("rain all day that stays for days says both", () => {
    const w = week(
      day("2026-11-17", { code: rain }),
      day("2026-11-18", { code: rain }),
      day("2026-11-19", { code: rain }),
      day("2026-11-20", { code: rain }),
    );
    expect(keys(w, 10)).toEqual(["rain_all", "wet_days"]);
  });

  it("rain that stops today and a dry tomorrow gives the hour and the relief", () => {
    const w = week(
      day("2026-11-18", { code: (h) => (h < 14 ? 61 : 3) }),
      day("2026-11-19", { code: dry }),
    );
    const talk = buildDayTalk(w, "2026-11-18", 9);
    expect(talk[0]).toEqual({ key: "rain_ends", time: "14:00" });
    expect(talk[1].key).toBe("dry_tomorrow");
  });

  it("rain with strong wind speaks of the umbrella, not of the days ahead", () => {
    const w = week(
      day("2026-11-18", { code: rain, gust: () => 47 }),
      day("2026-11-19", { code: rain }),
    );
    expect(keys(w, 12)).toEqual(["rain_all", "wind_rain"]);
  });

  it("a dry day before rain warns about tomorrow", () => {
    const w = week(
      day("2026-11-18", { code: dry }),
      day("2026-11-19", { code: rain }),
    );
    expect(keys(w, 10)).toEqual(["rain_returns", "grey"]);
  });

  it("sun after grey days is named as such and wind stays silent when calm", () => {
    const w = week(
      day("2026-11-17", { code: dry }),
      day("2026-11-18", { code: sunny }),
      day("2026-11-19", { code: sunny }),
    );
    expect(keys(w, 9)).toEqual(["sun_after_grey"]);
  });

  it("after 20:00 it talks about tomorrow", () => {
    const w = week(
      day("2026-11-18", { code: dry }),
      day("2026-11-19", { code: rain, wind: () => 30 }),
    );
    expect(keys(w, 21)).toEqual(["tm_rain", "tm_and_wind"]);
  });

  it("a dark calm evening says it is calm instead of reading numbers", () => {
    const w = week(
      day("2026-11-18", { code: dry }),
      day("2026-11-19", { code: dry }),
    );
    expect(keys(w, 18)).toEqual(["calm"]);
  });

  it("rain that already passed this morning is not followed by a dangling 'but tomorrow'", () => {
    const w = week(
      day("2026-11-18", { code: (h) => (h < 9 ? 61 : 3) }),
      day("2026-11-19", { code: dry }),
    );
    expect(keys(w, 11)[0]).toBe("rain_over");
  });

  it("rain that keeps going in the evening is said until night, not until evening", () => {
    const w = week(
      day("2026-11-18", { code: rain }),
      day("2026-11-19", { code: dry }),
    );
    expect(keys(w, 18)).toEqual(["rain_night", "dry_tomorrow"]);
  });

  it("names the hour a thunderstorm comes", () => {
    const w = week(day("2026-11-18", { code: (h) => (h === 16 ? 95 : 3) }));
    expect(buildDayTalk(w, "2026-11-18", 10)[0]).toEqual({
      key: "thunder",
      time: "16:00",
    });
  });
});

describe("phrase tables", () => {
  const all = [
    "rain_all",
    "rain_ends",
    "rain_later",
    "snow_all",
    "snow_ends",
    "snow_later",
    "thunder",
    "ice",
    "wet_tomorrow",
    "wet_days",
    "dry_tomorrow",
    "rain_returns",
    "dry_after_wet",
    "wind_strong",
    "wind_rain",
    "wind_later",
    "sun",
    "sun_after_grey",
    "grey",
    "grey_streak",
    "clears_later",
    "calm",
    "rain_night",
    "snow_night",
    "rain_over",
    "tm_and_wind",
    "tm_rain",
    "tm_snow",
    "tm_dry",
    "tm_wind",
    "tm_sun",
    "tm_grey",
  ];
  it.each([
    ["uk", uk],
    ["ru", ru],
    ["en", en],
  ])("%s has two variants of every item", (_, file) => {
    const table = (file as unknown as { day_talk: Record<string, unknown> })
      .day_talk;
    all.forEach((key) => {
      expect(typeof table[`${key}_1`]).toBe("string");
      expect(typeof table[`${key}_2`]).toBe("string");
    });
  });
});

describe("old rain", () => {
  it("morning rain is not mentioned in the evening", () => {
    const w = week(
      day("2026-11-18", { code: (h) => (h < 9 ? 61 : 3) }),
      day("2026-11-19", { code: dry }),
    );
    expect(keys(w, 18)).toEqual(["calm"]);
  });
});
