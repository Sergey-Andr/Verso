import { beforeEach, describe, expect, it } from "vitest";
import {
  currentSlot,
  signWeather,
  verifyWeather,
  type SignedWeather,
} from "@/app/api/compare/signature";

const KYIV = { lat: 50.4501, lon: 30.5234 };

const weather: SignedWeather = {
  temperature: 21.4,
  weatherCode: 2,
  windSpeed: 3.2,
  isNight: false,
  windNow: 2.1,
  apparentTemperature: 19.8,
  humidity: 64,
  uvIndexMax: 4.5,
  tempMin: 14.2,
  tempMax: 23.6,
  precipitation: 10,
  gusts: 8.4,
  snowDepth: 0,
  utcOffset: 10800,
  events: "windless,wind_rises:20",
};

const sign = () =>
  signWeather(KYIV.lat, KYIV.lon, weather, currentSlot()) as string;

describe("подпись погоды", () => {
  beforeEach(() => {
    process.env.COMPARE_SECRET = "test-secret";
  });

  it("принимает собственную подпись", () => {
    expect(
      verifyWeather(KYIV.lat, KYIV.lon, weather, currentSlot(), sign()),
    ).toBe(true);
  });

  it("отвергает подменённую температуру", () => {
    expect(
      verifyWeather(
        KYIV.lat,
        KYIV.lon,
        { ...weather, temperature: 45 },
        currentSlot(),
        sign(),
      ),
    ).toBe(false);
  });

  it("отвергает подменённый код погоды", () => {
    expect(
      verifyWeather(
        KYIV.lat,
        KYIV.lon,
        { ...weather, weatherCode: 95 },
        currentSlot(),
        sign(),
      ),
    ).toBe(false);
  });

  it("отвергает чужие координаты при верной подписи", () => {
    expect(verifyWeather(0, 0, weather, currentSlot(), sign())).toBe(false);
  });

  it("отвергает просроченный отрезок", () => {
    const old = currentSlot() - 5;
    const signature = signWeather(KYIV.lat, KYIV.lon, weather, old) as string;

    expect(verifyWeather(KYIV.lat, KYIV.lon, weather, old, signature)).toBe(
      false,
    );
  });

  it("без ключа не подписывает и не принимает", () => {
    const signature = sign();
    delete process.env.COMPARE_SECRET;

    expect(signWeather(KYIV.lat, KYIV.lon, weather, currentSlot())).toBeNull();
    expect(
      verifyWeather(KYIV.lat, KYIV.lon, weather, currentSlot(), signature),
    ).toBe(false);
  });
});
