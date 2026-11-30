import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/providerCooldown", () => ({
  isProviderBlocked: async () => false,
  blockProvider: async () => {},
}));

const DAYS = 14;
const HOURS = DAYS * 24;

const series = (value: number) => Array.from({ length: HOURS }, () => value);

const days = (count: number) =>
  Array.from({ length: count }, (_, i) => `2026-06-${String(14 + i).padStart(2, "0")}`);

const dayTemperatures = (perDay: number[]) =>
  perDay.flatMap((value) => Array.from({ length: 24 }, () => value));

const forecastBody = (temperature: number[] = series(18)) => ({
  latitude: 50.45,
  longitude: 30.52,
  timezone: "Europe/Kyiv",
  utc_offset_seconds: 10800,
  daily: {
    time: days(DAYS),
    weather_code: days(DAYS).map(() => 3),
    precipitation_probability_mean: days(DAYS).map(() => 10),
    precipitation_sum: days(DAYS).map(() => 0),
    precipitation_hours: days(DAYS).map(() => 0),
    sunshine_duration: days(DAYS).map(() => 3600),
    daylight_duration: days(DAYS).map(() => 7200),
  },
  hourly: {
    temperature_2m: temperature,
    apparent_temperature: series(17),
    wind_speed_10m: series(3),
    wind_direction_10m: series(180),
    wind_gusts_10m: series(6),
    relative_humidity_2m: series(60),
    dew_point_2m: series(10),
    visibility: series(10000),
    cloud_cover: series(20),
    cloud_cover_low: series(10),
    cloud_cover_mid: series(5),
    cloud_cover_high: series(5),
    uv_index: series(1),
    is_day: series(1),
    weather_code: series(3),
  },
});

const airBody = () => ({
  hourly: {
    european_aqi: series(30),
    pm2_5: series(5),
    pm10: series(10),
    ozone: series(50),
    nitrogen_dioxide: series(5),
    alder_pollen: series(0),
    birch_pollen: series(0),
    grass_pollen: series(0),
    mugwort_pollen: series(0),
    ragweed_pollen: series(0),
  },
});

const ok = (body: unknown) =>
  ({
    ok: true,
    status: 200,
    headers: new Headers(),
    json: async () => body,
  }) as unknown as Response;

const COORDS = { lat: 50.45, lon: 30.52 };

let load: typeof import("@/services/forecast");

beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-21T09:00:00Z"));
  load = await import("@/services/forecast");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("свежесть прогноза", () => {
  it("до первого запроса о свежести ничего не известно", () => {
    expect(load.readForecastFreshness(COORDS)).toBeNull();
  });

  it("удачный запрос отмечается временем получения и не считается старым", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        String(url).includes("air-quality")
          ? ok(airBody())
          : ok(forecastBody()),
      ),
    );

    await load.fetchForecast(COORDS);

    expect(load.readForecastFreshness(COORDS)).toEqual({
      fetchedAt: Date.now(),
      stale: false,
    });
  });

  it("откат на последние известные данные помечает их старыми и хранит прежнее время", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        String(url).includes("air-quality")
          ? ok(airBody())
          : ok(forecastBody()),
      ),
    );
    await load.fetchForecast(COORDS);
    const firstAt = Date.now();

    vi.setSystemTime(new Date("2026-06-21T12:00:00Z"));
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("fetch failed");
      }),
    );

    const data = await load.fetchForecast(COORDS);

    expect(Object.keys(data).length).toBeGreaterThan(0);
    expect(load.readForecastFreshness(COORDS)).toEqual({
      fetchedAt: firstAt,
      stale: true,
    });
  });

  it("отказ без сохранённых данных свежести не выдумывает", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("fetch failed");
      }),
    );

    await expect(load.fetchForecast({ lat: 10, lon: 10 })).rejects.toThrow();
    expect(load.readForecastFreshness({ lat: 10, lon: 10 })).toBeNull();
  });
});

describe("неделя истории в запросе прогноза", () => {
  const stubWith = (temperature: number[]) =>
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        String(url).includes("air-quality")
          ? ok(airBody())
          : ok(forecastBody(temperature)),
      ),
    );

  it("просит у провайдера семь прошедших дней в обоих запросах", async () => {
    const fetchMock = vi.fn(async (url: string) =>
      String(url).includes("air-quality") ? ok(airBody()) : ok(forecastBody()),
    );
    vi.stubGlobal("fetch", fetchMock);

    await load.fetchForecast(COORDS);

    const urls = fetchMock.mock.calls.map(([url]) => new URL(String(url)));
    expect(urls).toHaveLength(2);
    urls.forEach((url) => expect(url.searchParams.get("past_days")).toBe("7"));
  });

  it("начинает прогноз с сегодняшнего дня города, а не с прошедших", async () => {
    stubWith(series(18));

    const data = await load.fetchForecast(COORDS);

    expect(Object.keys(data)[0]).toBe("2026-06-21");
    expect(Object.keys(data)).toHaveLength(7);
  });

  it("сравнивает сегодня со вчерашним днём, а не с самым старым", async () => {
    const perDay = Array.from({ length: DAYS }, (_, i) => i);
    stubWith(dayTemperatures(perDay));

    const data = await load.fetchForecast(COORDS);
    const today = data["2026-06-21"];

    expect(today.vsYesterday?.temperature).toBe(1);
    expect(today.tempVsPrev).toBe(1);
  });
});
