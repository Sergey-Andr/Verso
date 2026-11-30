import { describe, expect, it } from "vitest";
import { WeatherForecastData } from "@/types/forecast";
import uk from "@/locales/uk/translation.json";
import ru from "@/locales/ru/translation.json";
import en from "@/locales/en/translation.json";
import {
  buildNotification,
  noticeKinds,
  upcomingHours,
} from "@/services/push/message";

const OFFSET = 2 * 3600;

type HourPatch = Partial<{
  code: number;
  wind: number;
  gust: number;
  feels: number;
}>;

const day = (
  date: string,
  patch: Record<number, HourPatch> = {},
): WeatherForecastData[string] => {
  const at = (hour: number) => patch[hour] ?? {};
  const series = (pick: (p: HourPatch) => number | undefined, base: number) =>
    Array.from({ length: 24 }, (_, hour) => pick(at(hour)) ?? base);
  return {
    date,
    temperature: series((p) => p.feels, 5),
    feelsLike: series((p) => p.feels, 3),
    windSpeed: series((p) => p.wind, 10),
    windGusts: series((p) => p.gust, 15),
    windDirection: [],
    humidity: [],
    uvIndex: [],
    cloudCover: [],
    airQuality: [],
    hourlyWeatherCode: series((p) => p.code, 3),
    utcOffsetSeconds: OFFSET,
    weatherCode: 3,
    precipitation: 0,
    precipitationSum: 0,
    precipitationHours: 0,
    maxTemperature: 5,
    minTemperature: 5,
  };
};

const forecast = (
  today: Record<number, HourPatch> = {},
  tomorrow: Record<number, HourPatch> = {},
): WeatherForecastData => ({
  "2026-11-29": day("2026-11-29", today),
  "2026-11-30": day("2026-11-30", tomorrow),
});

const LOCAL_8 = new Date("2026-11-29T06:00:00Z");

const kindsAt = (data: WeatherForecastData, now = LOCAL_8) =>
  noticeKinds(upcomingHours(data, now));

describe("notification text", () => {
  it("reads the next three hours of the city's own clock, not of the server", () => {
    const data = forecast({ 8: { wind: 40 }, 11: { code: 63 } });
    expect(kindsAt(data)).toEqual(["wind"]);
  });

  it("continues into the next day after midnight", () => {
    const hours = upcomingHours(
      forecast({}, { 0: { code: 61 } }),
      new Date("2026-11-29T21:00:00Z"),
    );
    expect(hours).toHaveLength(3);
    expect(noticeKinds(hours)).toEqual(["rain"]);
  });

  it("says what to do when it is windy", () => {
    expect(kindsAt(forecast({ 9: { gust: 55 } }))).toEqual(["wind"]);
    expect(kindsAt(forecast({ 9: { wind: 35, gust: 49 } }))).toEqual(["calm"]);
  });

  it("puts the most important two notices first", () => {
    expect(
      kindsAt(forecast({ 8: { code: 95, wind: 50, feels: -12 } })),
    ).toEqual(["thunder", "frost"]);
    expect(kindsAt(forecast({ 8: { code: 61, wind: 40 } }))).toEqual([
      "rain",
      "wind",
    ]);
  });

  it("names snow instead of rain when both codes appear", () => {
    expect(kindsAt(forecast({ 8: { code: 61 }, 9: { code: 73 } }))).toEqual([
      "snow",
    ]);
  });

  it("tells frost and heat by the feels-like temperature", () => {
    expect(kindsAt(forecast({ 10: { feels: -8 } }))).toEqual(["frost"]);
    expect(kindsAt(forecast({ 10: { feels: 30 } }))).toEqual(["heat"]);
    expect(kindsAt(forecast({ 10: { feels: -7 } }))).toEqual(["calm"]);
  });

  it("builds the title, body and link in the subscriber's language", () => {
    const data = forecast({ 8: { wind: 40 } });
    const base = { forecast: data, lat: 55.7, lon: 21.13, now: LOCAL_8 };

    const ukMessage = buildNotification({
      ...base,
      cityLabel: "Клайпеда",
      placeId: 598098,
      lang: "uk",
    });
    expect(ukMessage).toEqual({
      title: "Клайпеда — найближчі години",
      body: uk.notifications.push.wind,
      url: "/uk/%D0%BF%D0%BE%D0%B3%D0%BE%D0%B4%D0%B0/%D0%9A%D0%BB%D0%B0%D0%B9%D0%BF%D0%B5%D0%B4%D0%B0/598098",
      tag: "verso-weather",
    });

    expect(
      buildNotification({
        ...base,
        lat: 55.70681234,
        lon: 21.13912345,
        cityLabel: "Klaipėda",
        lang: "en",
      })?.url,
    ).toBe("/en/weather/Klaip%C4%97da/55.71/21.14");

    expect(
      buildNotification({ ...base, cityLabel: "Клайпеда", lang: "ru" })?.body,
    ).toBe(ru.notifications.push.wind);
    expect(
      buildNotification({ ...base, cityLabel: "Klaipėda", lang: "en" })?.title,
    ).toBe("Klaipėda — next few hours");
  });

  it("writes every phrase in all three languages", () => {
    for (const strings of [uk, ru, en]) {
      for (const key of Object.keys(uk.notifications.push)) {
        expect(
          (strings.notifications.push as Record<string, string>)[key],
        ).toBeTruthy();
      }
    }
  });

  it("joins two phrases into one body", () => {
    const message = buildNotification({
      forecast: forecast({ 8: { code: 61, wind: 40 } }),
      cityLabel: "Kyiv",
      lat: 50.45,
      lon: 30.52,
      lang: "en",
      now: LOCAL_8,
    });
    expect(message?.body).toBe(
      `${en.notifications.push.rain} ${en.notifications.push.wind}`,
    );
  });

  it("gives nothing when the forecast has no hours for now", () => {
    expect(
      buildNotification({
        forecast: {},
        cityLabel: "Kyiv",
        lat: 0,
        lon: 0,
        lang: "uk",
        now: LOCAL_8,
      }),
    ).toBeNull();
  });
});
