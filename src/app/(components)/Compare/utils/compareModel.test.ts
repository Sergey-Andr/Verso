import { describe, expect, it } from "vitest";
import {
  compareMetrics,
  MetricFacts,
  pickActivity,
  pickHero,
  precipitationKind,
  temperatureDelta,
  SideFacts,
} from "@/app/(components)/Compare/utils/compareModel";

const side = (over: Partial<SideFacts> = {}): SideFacts => ({
  weatherCode: 0,
  temperature: 20,
  windSpeed: 10,
  isNight: false,
  ...over,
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

  it("ясно, облачно и туман осадками не являются", () => {
    expect(precipitationKind(0)).toBeNull();
    expect(precipitationKind(3)).toBeNull();
    expect(precipitationKind(45)).toBeNull();
  });
});

describe("temperatureDelta", () => {
  it("считает по тем же округлённым числам, что стоят в сцене", () => {
    expect(
      temperatureDelta(
        side({ temperature: 21.9 }),
        side({ temperature: 29.1 }),
      ),
    ).toEqual({
      warm: "right",
      degrees: 8,
    });
  });

  it("направление называет стороной, а не знаком", () => {
    expect(
      temperatureDelta(side({ temperature: 30 }), side({ temperature: 22 })),
    ).toEqual({
      warm: "left",
      degrees: 8,
    });
  });

  it("одинаковые показания разницей не считаются", () => {
    expect(
      temperatureDelta(
        side({ temperature: 22.4 }),
        side({ temperature: 22.9 }),
      ),
    ).toEqual({
      warm: null,
      degrees: 0,
    });
  });

  it("ниже нуля направление не путается", () => {
    expect(
      temperatureDelta(side({ temperature: -5 }), side({ temperature: -12 })),
    ).toEqual({
      warm: "left",
      degrees: 7,
    });
  });
});

describe("pickHero", () => {
  it("гроза важнее любой разницы температур", () => {
    expect(
      pickHero(side({ weatherCode: 95 }), side({ temperature: 40 })),
    ).toEqual({ kind: "storm", side: "left" });
  });

  it("осадки у одного важнее разницы температур", () => {
    expect(
      pickHero(side({ weatherCode: 63 }), side({ temperature: 40 })),
    ).toEqual({
      kind: "precipitation",
      wet: "left",
      dry: "right",
      precipitation: "rain",
    });
  });

  it("дождь у обоих осадками не различает — говорит о температуре", () => {
    expect(
      pickHero(
        side({ weatherCode: 63, temperature: 10 }),
        side({ weatherCode: 61, temperature: 20 }),
      ),
    ).toEqual({ kind: "temperature", warm: "right", degrees: 10 });
  });

  it("крупная разница температур важнее разницы дня и ночи", () => {
    expect(
      pickHero(
        side({ temperature: 10 }),
        side({ temperature: 25, isNight: true }),
      ),
    ).toEqual({ kind: "temperature", warm: "right", degrees: 15 });
  });

  it("при мелкой разнице температур важнее день против ночи", () => {
    expect(
      pickHero(
        side({ temperature: 20 }),
        side({ temperature: 23, isNight: true }),
      ),
    ).toEqual({ kind: "daynight", night: "right", day: "left" });
  });

  it("разница в два градуса ещё называется, в один — уже нет", () => {
    expect(
      pickHero(side({ temperature: 20 }), side({ temperature: 22 })),
    ).toEqual({
      kind: "temperature",
      warm: "right",
      degrees: 2,
    });
    expect(
      pickHero(side({ temperature: 20 }), side({ temperature: 21 })),
    ).toEqual({
      kind: "same",
    });
  });
});

describe("pickActivity", () => {
  it("пляж только в тепле, ясности и без ветра", () => {
    expect(
      pickActivity(
        side({ temperature: 28 }),
        side({ temperature: 10, weatherCode: 3 }),
      ),
    ).toEqual({ kind: "beach", side: "left" });
  });

  it("ветер отменяет пляж, но прогулка остаётся", () => {
    expect(
      pickActivity(
        side({ temperature: 28, windSpeed: 35 }),
        side({ temperature: 5, weatherCode: 3 }),
      ),
    ).toEqual({ kind: "walk", side: "left" });
  });

  it("под дождём и ночью занятие не называется вовсе", () => {
    expect(
      pickActivity(
        side({ temperature: 28, weatherCode: 63 }),
        side({ temperature: 28, isNight: true }),
      ),
    ).toBeNull();
  });

  it("зимой обеим сторонам занятие не предлагается", () => {
    expect(
      pickActivity(side({ temperature: -3 }), side({ temperature: 1 })),
    ).toBeNull();
  });

  it("когда обеим годится одно и то же, выбирается более тёплая", () => {
    expect(
      pickActivity(side({ temperature: 18 }), side({ temperature: 22 })),
    ).toEqual({ kind: "walk", side: "right" });
  });
});

describe("compareMetrics", () => {
  const facts = (over: Partial<MetricFacts> = {}): MetricFacts => ({
    precipitation: 10,
    windSpeed: 10,
    tempMax: 20,
    tempMin: 10,
    ...over,
  });

  const notableOf = (rows: ReturnType<typeof compareMetrics>, key: string) =>
    rows.find((row) => row.key === key)?.notable;

  it("строки идут в одном порядке независимо от данных", () => {
    expect(compareMetrics(facts(), facts()).map((row) => row.key)).toEqual([
      "rain",
      "wind",
      "day",
    ]);
  });

  it("отмечает строку, где места заметно расходятся, и не называет лучшую сторону", () => {
    const rows = compareMetrics(
      facts({ precipitation: 5, windSpeed: 30 }),
      facts({ precipitation: 60, windSpeed: 4 }),
    );
    expect(notableOf(rows, "rain")).toBe(true);
    expect(notableOf(rows, "wind")).toBe(true);
    expect(Object.keys(rows[0])).toEqual(["key", "notable"]);
  });

  it("расхождение дневной температуры считается в обе стороны одинаково", () => {
    expect(
      notableOf(
        compareMetrics(facts({ tempMax: 18 }), facts({ tempMax: 27 })),
        "day",
      ),
    ).toBe(true);
    expect(
      notableOf(
        compareMetrics(facts({ tempMax: 27 }), facts({ tempMax: 18 })),
        "day",
      ),
    ).toBe(true);
  });

  it("разница меньше порога заметности не отмечается", () => {
    const rows = compareMetrics(
      facts({ precipitation: 10, windSpeed: 11, tempMax: 20 }),
      facts({ precipitation: 20, windSpeed: 14, tempMax: 21 }),
    );
    expect(rows.every((row) => row.notable === false)).toBe(true);
  });

  it("считает по тем же округлённым числам, что нарисованы в строке", () => {
    expect(
      notableOf(
        compareMetrics(facts({ windSpeed: 9.6 }), facts({ windSpeed: 15.4 })),
        "wind",
      ),
    ).toBe(true);
  });

  it("пропущенное значение отметки не даёт", () => {
    const rows = compareMetrics(
      facts({ precipitation: Number.NaN }),
      facts({ precipitation: 80 }),
    );
    expect(notableOf(rows, "rain")).toBe(false);
  });
});
