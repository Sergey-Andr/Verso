import { describe, expect, it } from "vitest";
import { SideFacts } from "@/app/(components)/Compare/utils/compareModel";
import {
  collectEvents,
  DayCurve,
  DayEventId,
  EVENT_ORDER,
  EVENT_TOPIC,
  parseEvents,
  serializeEvents,
} from "@/app/(components)/Compare/utils/dayEvents";
import { classifySide } from "@/app/(components)/Compare/utils/sideMode";
import type { Season } from "@/utils/season";

const side = (patch: Partial<SideFacts>): SideFacts => ({
  weatherCode: 0,
  temperature: 20,
  windSpeed: 10,
  isNight: false,
  ...patch,
});

const flat = (value: number | null, length = 24): (number | null)[] =>
  Array.from({ length }, () => value);

const curve = (patch: Partial<DayCurve>): DayCurve => ({
  weatherCode: flat(0),
  temperature: flat(20),
  apparent: flat(20),
  wind: flat(5),
  uv: flat(1),
  ...patch,
});

const ids = (
  facts: SideFacts,
  season: Season,
  extra: Partial<Parameters<typeof collectEvents>[0]> = {},
): DayEventId[] =>
  collectEvents({
    facts,
    season,
    mode: classifySide(facts, season),
    hour: 12,
    ...extra,
  }).map((event) => event.id);

describe("порядок событий", () => {
  it("покрывает все объявленные события", () => {
    expect([...EVENT_ORDER].sort()).toEqual(
      (Object.keys(EVENT_TOPIC) as DayEventId[]).sort(),
    );
  });
});

describe("события без почасовых рядов", () => {
  it("херсонский день: жарче на ощупь, штиль, злое солнце, душная ночь", () => {
    const found = ids(
      side({
        temperature: 30,
        apparentTemperature: 36,
        windNow: 3,
        humidity: 75,
        uvIndexMax: 9,
        tempMin: 24,
        tempMax: 33,
      }),
      "summer",
    );

    expect(found).toContain("feels_hotter");
    expect(found).toContain("muggy");
    expect(found).toContain("windless");
    expect(found).toContain("shade_reading");
    expect(found).toContain("tropical_night");
  });

  it("сухая жара и душная жара — разные события", () => {
    const dry = ids(
      side({ temperature: 32, apparentTemperature: 31, humidity: 30 }),
      "summer",
    );
    expect(dry).toContain("dry_heat");
    expect(dry).not.toContain("muggy");
  });

  it("злое солнце под облаками не обещает тени", () => {
    const overcast = ids(
      side({ weatherCode: 3, temperature: 28, uvIndexMax: 9 }),
      "summer",
    );

    expect(overcast).toContain("harsh_sun");
    expect(overcast).not.toContain("shade_reading");
  });

  it("метель отличается от снегопада силой ветра", () => {
    const snowy = side({ weatherCode: 73, temperature: -5, windNow: 10 });
    expect(ids(snowy, "winter")).toContain("snowfall");
    expect(ids({ ...snowy, windNow: 45 }, "winter")).toContain("blizzard");
  });

  it("весенние ночные заморозки при дневном плюсе", () => {
    const found = ids(
      side({ temperature: 12, tempMin: -1, tempMax: 13 }),
      "warming",
    );

    expect(found).toContain("night_frost");
  });

  it("гроза выключает события целиком", () => {
    expect(
      collectEvents({
        facts: side({ weatherCode: 95 }),
        season: "summer",
        mode: "storm",
        hour: 12,
      }),
    ).toEqual([]);
  });
});

describe("события с почасовыми рядами", () => {
  it("ветер поднимется — час перехода в заметную полосу", () => {
    const found = collectEvents({
      facts: side({ temperature: 30, windNow: 3 }),
      season: "summer",
      mode: "warm",
      hour: 12,
      curve: curve({
        wind: flat(3).map((value, at) => (at >= 20 ? 25 : value)),
      }),
    });

    expect(found).toContainEqual({ id: "wind_rises", at: 20 });
  });

  it("дождь начнётся и кончится считаются от того, что сейчас", () => {
    const starts = collectEvents({
      facts: side({ weatherCode: 0 }),
      season: "cooling",
      mode: "brisk",
      hour: 10,
      curve: curve({
        weatherCode: flat(0).map((value, at) => (at >= 15 ? 61 : value)),
      }),
    });
    expect(starts).toContainEqual({ id: "rain_starts", at: 15 });

    const ends = collectEvents({
      facts: side({ weatherCode: 61 }),
      season: "cooling",
      mode: "wet",
      hour: 10,
      curve: curve({
        weatherCode: flat(61).map((value, at) => (at >= 14 ? 0 : value)),
      }),
    });
    expect(ends).toContainEqual({ id: "rain_ends", at: 14 });
  });

  it("пик жары берётся по ощущаемой, а вечернее облегчение — по падению", () => {
    const found = collectEvents({
      facts: side({ temperature: 30, apparentTemperature: 32 }),
      season: "summer",
      mode: "scorch",
      hour: 11,
      curve: curve({
        apparent: flat(32).map((value, at) => {
          if (at === 15) return 38;
          if (at >= 21) return 24;
          return value;
        }),
      }),
    });

    expect(found).toContainEqual({ id: "heat_peak", at: 15, weight: 0.5 });
    expect(found).toContainEqual({ id: "evening_relief", at: 21, weight: 0.4 });
  });

  it("пик ультрафиолета появляется только когда он злой", () => {
    const mild = collectEvents({
      facts: side({ temperature: 24 }),
      season: "summer",
      mode: "warm",
      hour: 10,
      curve: curve({ uv: flat(4) }),
    });
    expect(mild.map((event) => event.id)).not.toContain("uv_peak");

    const harsh = collectEvents({
      facts: side({ temperature: 24 }),
      season: "summer",
      mode: "warm",
      hour: 10,
      curve: curve({
        uv: flat(4).map((value, at) => (at === 14 ? 9 : value)),
      }),
    });
    expect(harsh).toContainEqual({ id: "uv_peak", at: 14, weight: 0.3 });
  });
});

describe("вес признака", () => {
  it("растёт вместе с превышением собственного порога", () => {
    const weightOf = (uv: number) =>
      collectEvents({
        facts: side({ temperature: 24, uvIndexMax: uv }),
        season: "summer",
        mode: "warm",
        hour: 10,
      }).find((event) => event.id === "shade_reading")?.weight;

    expect(weightOf(8)).toBe(0);
    expect(weightOf(10)).toBe(0.5);
    expect(weightOf(12)).toBe(1);
    expect(weightOf(20)).toBe(1);
  });

  it("ставит тяжёлое впереди лёгкого", () => {
    const events = collectEvents({
      facts: side({
        temperature: 30,
        apparentTemperature: 38,
        uvIndexMax: 9,
        humidity: 95,
        tempMin: 26,
        tempMax: 34,
      }),
      season: "summer",
      mode: "scorch",
      hour: 10,
    });

    const weights = events.map((event) => event.weight ?? 0);
    expect(weights).toEqual([...weights].sort((a, b) => b - a));
  });

  it("переживает строку адреса картинки", () => {
    const events = [
      { id: "muggy" as const, weight: 0.7 },
      { id: "rain_window" as const, at: 12, until: 15, weight: 0.3 },
      { id: "grey_day" as const },
    ];

    expect(parseEvents(serializeEvents(events))).toEqual(events);
  });
});

describe("горизонт ночной стороны", () => {
  const nightFacts = side({
    weatherCode: 3,
    temperature: -2,
    apparentTemperature: -4,
    isNight: true,
    latitude: 50.4,
  });

  const overnight = (): DayCurve => {
    const codes = flat(3, 48);
    for (let at = 25; at < 30; at++) codes[at] = 73;

    return curve({
      weatherCode: codes,
      temperature: flat(-2, 48),
      apparent: flat(-4, 48),
      wind: flat(5, 48),
      uv: flat(0, 48),
    });
  };

  it("видит снег после полуночи и называет час по циферблату", () => {
    const events = collectEvents({
      facts: nightFacts,
      season: "winter",
      mode: "night",
      hour: 23,
      curve: overnight(),
    });

    expect(events.find((event) => event.id === "rain_starts")?.at).toBe(1);
  });

  it("дневной стороне те же ряды ничего не дают: день кончился в полночь", () => {
    const events = collectEvents({
      facts: side({ ...nightFacts, isNight: false }),
      season: "winter",
      mode: "chilly",
      hour: 23,
      curve: overnight(),
    });

    expect(events.some((event) => event.id === "rain_starts")).toBe(false);
  });
});

describe("завтра и световой день", () => {
  it("завтрашний перелом считается от сегодняшнего максимума", () => {
    const found = ids(side({ temperature: 25, tempMax: 26 }), "summer", {
      tomorrow: {
        weatherCode: 61,
        tempMin: 14,
        tempMax: 18,
        rainChance: 80,
      },
    });

    expect(found).toContain("tomorrow_colder");
    expect(found).toContain("tomorrow_rain");
  });

  it("ранние сумерки и короткий день — разные события", () => {
    const found = ids(side({ temperature: 5 }), "cooling", {
      sunsetHour: 16.5,
      daylightHours: 7.5,
    });

    expect(found).toContain("early_dark");
    expect(found).toContain("short_day");
  });
});

describe("сила осадков и небо — признаки, а не режимы", () => {
  it("морось и ливень различаются признаком при одном режиме дождя", () => {
    const light = ids(side({ weatherCode: 53, temperature: 10 }), "cooling");
    const heavy = ids(side({ weatherCode: 82, temperature: 10 }), "cooling");

    expect(light).toContain("drizzle");
    expect(light).not.toContain("heavy_rain");
    expect(heavy).toContain("heavy_rain");
    expect(heavy).not.toContain("drizzle");
  });

  it("ясное и затянутое небо различаются признаком при одном режиме", () => {
    const cool = { temperature: 12, apparentTemperature: 12, windNow: 5 };

    expect(ids(side({ ...cool, weatherCode: 0 }), "cooling")).toContain(
      "clear_day",
    );
    expect(ids(side({ ...cool, weatherCode: 3 }), "cooling")).toContain(
      "grey_day",
    );
    expect(ids(side({ ...cool, weatherCode: 2 }), "cooling")).not.toContain(
      "grey_day",
    );
  });
});

describe("перенос событий в адрес", () => {
  it("пережимается и разбирается без потерь", () => {
    const events = [
      { id: "shade_reading" as DayEventId },
      { id: "wind_rises" as DayEventId, at: 20 },
      { id: "tropical_night" as DayEventId },
    ];

    const raw = serializeEvents(events);
    expect(raw).toBe("shade_reading,wind_rises:20,tropical_night");
    expect(parseEvents(raw)).toEqual(events);
  });

  it("выдуманные имена и часы отбрасываются", () => {
    expect(parseEvents("nonsense,wind_rises:99,windless")).toEqual([
      { id: "wind_rises" },
      { id: "windless" },
    ]);
    expect(parseEvents(null)).toEqual([]);
  });
});
