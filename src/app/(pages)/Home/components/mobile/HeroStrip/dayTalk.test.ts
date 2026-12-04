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

const at = (w: WeatherForecastData, hour: number) =>
  buildDayTalk(w, "2026-11-18", hour);

describe("buildDayTalk", () => {
  it("rain all day that stays for days is one thought about the long rain", () => {
    const w = week(
      day("2026-11-17", { code: rain }),
      day("2026-11-18", { code: rain }),
      day("2026-11-19", { code: rain }),
      day("2026-11-20", { code: rain }),
    );
    expect(at(w, 10)?.key).toBe("rain_all_cont");
  });

  it("the second rainy day in a row is said as a streak", () => {
    const w = week(
      day("2026-11-17", { code: rain }),
      day("2026-11-18", { code: rain }),
      day("2026-11-19", { code: rain }),
      day("2026-11-20", { code: dry }),
    );
    expect(at(w, 10)?.key).toBe("rain_all_streak");
  });

  it("rain that stops says when in words of the day, not the hour", () => {
    const w = week(
      day("2026-11-18", { code: (h) => (h < 14 ? 61 : 3) }),
      day("2026-11-19", { code: dry }),
    );
    expect(at(w, 9)).toEqual({
      key: "rain_ends",
      base: "rain_ends",
      when: "lunch",
    });
  });

  it("rain and strong wind become one thought", () => {
    const w = week(
      day("2026-11-18", { code: rain, gust: () => 47 }),
      day("2026-11-19", { code: dry }),
    );
    expect(at(w, 12)?.key).toBe("rain_all_wind");
  });

  it("rain that comes and goes is told as showers", () => {
    const w = week(
      day("2026-11-18", {
        code: (h) => ([11, 12, 17, 18].includes(h) ? 61 : 3),
      }),
    );
    expect(at(w, 9)?.key).toBe("rain_showers");
  });

  it("a dry day before several rainy ones says the rain is coming", () => {
    const w = week(
      day("2026-11-18", { code: dry }),
      day("2026-11-19", { code: rain }),
      day("2026-11-20", { code: rain }),
    );
    expect(at(w, 10)?.key).toBe("returns_long");
  });

  it("sun after grey days is named as such", () => {
    const w = week(
      day("2026-11-17", { code: dry }),
      day("2026-11-18", { code: sunny }),
      day("2026-11-19", { code: sunny }),
    );
    expect(at(w, 9)?.key).toBe("sun_after_grey");
  });

  it("after 20:00 it talks about tomorrow", () => {
    const w = week(
      day("2026-11-18", { code: dry }),
      day("2026-11-19", { code: rain, wind: () => 30 }),
    );
    expect(at(w, 21)?.key).toBe("tm_rain_wind");
  });

  it("rain that goes on into tomorrow is not called a new rain", () => {
    const w = week(
      day("2026-11-18", { code: rain }),
      day("2026-11-19", { code: rain }),
    );
    expect(at(w, 21)?.key).toBe("tm_rain_cont");
    expect(at(w, 18)?.base).toBe("rain_eve");
  });

  it("a dry afternoon after morning rain is a pause, not the last dry day", () => {
    const w = week(
      day("2026-11-18", { code: (h) => (h >= 9 && h <= 12 ? 61 : 3) }),
      day("2026-11-19", { code: rain }),
      day("2026-11-20", { code: rain }),
    );
    expect(at(w, 18)?.key).toBe("pause_long");
  });

  it("morning rain is not mentioned in a dark calm evening", () => {
    const w = week(
      day("2026-11-18", { code: (h) => (h < 9 ? 61 : 3) }),
      day("2026-11-19", { code: dry }),
    );
    expect(at(w, 18)?.key).toBe("calm");
  });

  it("rain that just stopped is said to be behind", () => {
    const w = week(
      day("2026-11-18", { code: (h) => (h < 9 ? 61 : 3) }),
      day("2026-11-19", { code: dry }),
    );
    expect(at(w, 11)?.key).toBe("dry_after");
  });

  it("names when a thunderstorm comes", () => {
    const w = week(day("2026-11-18", { code: (h) => (h === 16 ? 95 : 3) }));
    expect(at(w, 10)).toEqual({
      key: "thunder",
      base: "thunder",
      when: "afternoon",
    });
  });
});

describe("phrase tables", () => {
  const bases = [
    "rain_all",
    "rain_ends",
    "rain_later",
    "rain_showers",
    "snow_all",
    "snow_ends",
    "snow_later",
    "snow_showers",
    "thunder",
    "ice",
    "dry_after",
    "returns",
    "sun",
    "sun_after_grey",
    "grey",
    "grey_streak",
    "clears",
    "mixed",
    "wind",
    "wind_later",
    "calm",
    "tm_rain",
    "tm_snow",
    "tm_dry_after",
    "tm_sun",
    "tm_grey",
    "tm_wind",
    "tm_dry",
  ];
  const advice = {
    uk: /(?<![а-яіїєґ])(краще|парасол\S*|візьми|бери|вдягайся|не виходь)/i,
    ru: /(?<![а-яё])(лучше|зонт\S*|возьми|бери|одевайся|не выходи)/i,
    en: /\b(better|umbrella|take|wear|don't go)\b/i,
  };
  it.each([
    ["uk", uk],
    ["ru", ru],
    ["en", en],
  ] as const)(
    "%s has both variants of every situation and gives no advice",
    (lang, file) => {
      const table = (file as unknown as { day_talk: Record<string, unknown> })
        .day_talk;
      bases.forEach((key) => {
        expect(typeof table[`${key}_1`]).toBe("string");
        expect(typeof table[`${key}_2`]).toBe("string");
      });
      Object.entries(table)
        .filter(([k]) => k !== "when")
        .forEach(([, text]) =>
          expect(text as string).not.toMatch(advice[lang]),
        );
    },
  );
});
