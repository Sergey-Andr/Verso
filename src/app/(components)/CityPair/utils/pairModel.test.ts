import { describe, expect, it } from "vitest";
import {
  findUpcomingPrecipitation,
  precipitationKind,
  temperatureDifference,
} from "@/app/(components)/CityPair/utils/pairModel";

describe("temperatureDifference", () => {
  it("считает разницу по тем же числам, что стоят на экране", () => {
    expect(temperatureDifference(21.9, 29.1)).toEqual({
      direction: "warmer",
      degrees: 8,
    });
  });

  it("холоднее — это направление, а не отрицательное число", () => {
    expect(temperatureDifference(30, 22)).toEqual({
      direction: "colder",
      degrees: 8,
    });
  });

  it("одинаковые показания разницей не считаются", () => {
    expect(temperatureDifference(22.4, 22.9)).toEqual({
      direction: "same",
      degrees: 0,
    });
  });

  it("минус ниже нуля не путает направление", () => {
    expect(temperatureDifference(-5, -12)).toEqual({
      direction: "colder",
      degrees: 7,
    });
  });
});

describe("precipitationKind", () => {
  it("разделяет дождь, снег и грозу", () => {
    expect(precipitationKind(63)).toBe("rain");
    expect(precipitationKind(73)).toBe("snow");
    expect(precipitationKind(96)).toBe("storm");
  });

  it("гроза важнее дождя, который в неё входит", () => {
    expect(precipitationKind(95)).toBe("storm");
  });

  it("ясно и облачно осадками не являются", () => {
    expect(precipitationKind(0)).toBeNull();
    expect(precipitationKind(3)).toBeNull();
    expect(precipitationKind(45)).toBeNull();
  });

  it("отсутствующий код не выдаётся за погоду", () => {
    expect(precipitationKind(undefined)).toBeNull();
    expect(precipitationKind(NaN)).toBeNull();
  });
});

describe("findUpcomingPrecipitation", () => {
  const dry = (date: string) => ({ date, weatherCode: 0 });

  it("находит первый день с осадками и его удалённость", () => {
    const result = findUpcomingPrecipitation([
      dry("2026-08-08"),
      dry("2026-08-09"),
      { date: "2026-08-10", weatherCode: 63 },
      { date: "2026-08-11", weatherCode: 71 },
    ]);

    expect(result).toEqual({ kind: "rain", date: "2026-08-10", daysAhead: 2 });
  });

  it("если осадки уже сегодня, начинаться нечему", () => {
    expect(
      findUpcomingPrecipitation([
        { date: "2026-08-08", weatherCode: 61 },
        { date: "2026-08-09", weatherCode: 63 },
      ]),
    ).toBeNull();
  });

  it("сухая неделя не даёт события", () => {
    expect(
      findUpcomingPrecipitation([dry("2026-08-08"), dry("2026-08-09")]),
    ).toBeNull();
  });

  it("пустой прогноз не ломает поиск", () => {
    expect(findUpcomingPrecipitation([])).toBeNull();
  });

  it("сегодняшний день с неизвестным кодом не прячет завтрашний дождь", () => {
    expect(
      findUpcomingPrecipitation([
        { date: "2026-08-08" },
        { date: "2026-08-09", weatherCode: 65 },
      ]),
    ).toEqual({ kind: "rain", date: "2026-08-09", daysAhead: 1 });
  });
});
