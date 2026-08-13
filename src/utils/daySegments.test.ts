import { describe, expect, it } from "vitest";
import {
  buildDaySegments,
  getSegmentCodeAtHour,
  type DaySegmentSource,
} from "@/utils/daySegments";

const KYIV = {
  date: "2026-08-13",
  lat: 50.4501,
  lon: 30.5234,
  timezone: "Europe/Kyiv",
  utcOffsetSeconds: 3 * 3600,
};

const day = (hourly: number[]): DaySegmentSource => ({
  ...KYIV,
  hourlyWeatherCode: hourly,
});

describe("getSegmentCodeAtHour", () => {
  it("отдаёт код отрезка, а не одиночный час внутри него", () => {
    const hourly = Array.from({ length: 24 }, () => 1);
    hourly[12] = 0;

    expect(hourly[12]).toBe(0);
    expect(getSegmentCodeAtHour(day(hourly), 12)).toBe(1);
  });

  it("различает соседние отрезки разной погоды", () => {
    const hourly = Array.from({ length: 24 }, (_, hour) =>
      hour >= 11 && hour <= 16 ? 61 : 1,
    );

    expect(getSegmentCodeAtHour(day(hourly), 13)).toBe(61);
    expect(getSegmentCodeAtHour(day(hourly), 20)).toBe(1);
  });

  it("падает на почасовой код, когда отрезков нет", () => {
    expect(getSegmentCodeAtHour(day([]), 5)).toBeNull();
    expect(buildDaySegments(day([]))).toEqual([]);
  });
});
