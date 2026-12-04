import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cityWithPlace,
  fetchCityPlace,
  pickNearestPlace,
  placeLabel,
  placeOf,
} from "./cityPlace";

const ODESA_UA = {
  name: "Одеса",
  latitude: 46.48572,
  longitude: 30.74383,
  admin1: "Одеська Область",
  country: "Україна",
};

const ODESA_LT = {
  name: "Odesa",
  latitude: 54.50491,
  longitude: 24.82078,
  admin1: "Вільнюський повіт",
  country: "Литва",
};

describe("область одноимённого города", () => {
  it("из нескольких одноимённых берётся тот, что у координат адреса", () => {
    const results = [ODESA_UA, ODESA_LT];

    expect(pickNearestPlace(results, 54.50491, 24.82078)).toEqual({
      region: "Вільнюський повіт",
      country: "Литва",
    });
    expect(pickNearestPlace(results, 46.48572, 30.74383)?.country).toBe(
      "Україна",
    );
  });

  it("результат дальше тридцати километров чужим местом и считается", () => {
    expect(pickNearestPlace([ODESA_UA], 46.9, 30.74383)).toBeNull();
    expect(pickNearestPlace([ODESA_UA], 46.6, 30.74383)?.country).toBe(
      "Україна",
    );
  });

  it("заглавная «Область» из GeoNames приводится к строчной", () => {
    expect(pickNearestPlace([ODESA_UA], 46.48572, 30.74383)?.region).toBe(
      "Одеська область",
    );
  });

  it("подпись — область и страна, двое одноимённых различаются", () => {
    const ua = pickNearestPlace([ODESA_UA], 46.48572, 30.74383);
    const lt = pickNearestPlace([ODESA_LT], 54.50491, 24.82078);

    expect(placeLabel("Одеса", ua)).toBe("Одеська область, Україна");
    expect(placeLabel("Odesa", lt)).toBe("Вільнюський повіт, Литва");
  });

  it("область, повторяющая имя города, не печатается", () => {
    expect(
      placeLabel("Київ", { region: "Місто Київ", country: "Україна" }),
    ).toBe("Україна");
    expect(placeLabel("Odesa", { region: "Odesa", country: "Ukraine" })).toBe(
      "Ukraine",
    );
    expect(
      placeLabel("Одесса", { region: "Одесская область", country: "Украина" }),
    ).toBe("Одесская область, Украина");
  });

  it("без данных подписи нет", () => {
    expect(placeLabel("Київ", null)).toBeNull();
    expect(placeLabel("Київ", { region: null, country: null })).toBeNull();
  });
});

describe("одна область для поиска, страницы города и главной", () => {
  it("берётся первый уровень, а не район, даже если район есть", () => {
    expect(
      placeOf({
        name: "Одеса",
        admin1: "Одеська Область",
        admin2: "Odeskyi Raion",
        country: "Україна",
      } as Parameters<typeof placeOf>[0]),
    ).toEqual({ region: "Одеська область", country: "Україна" });
  });

  it("непереведённая область остаётся латиницей, а не пропадает", () => {
    expect(
      placeOf({
        name: "Córdoba",
        admin1: "Departamento de Bolívar",
        country: "Колумбія",
      }),
    ).toEqual({ region: "Departamento de Bolívar", country: "Колумбія" });
  });

  it("область, повторяющая название места у геокодера, не печатается, даже если город назван иначе", () => {
    const place = placeOf({
      name: "Київ",
      admin1: "Місто Київ",
      country: "Україна",
    });
    expect(placeLabel("kyiv", place)).toBe("Україна");
  });

  it("на карточке поиска область идёт раньше страны, как на странице города", () => {
    const place = placeOf({
      name: "Одеса",
      admin1: "Одеська Область",
      country: "Україна",
    });
    expect(cityWithPlace("Одеса", place)).toBe(
      "Одеса, Одеська область, Україна",
    );
    expect(cityWithPlace("Одеса", place)).toBe(
      `Одеса, ${placeLabel("Одеса", pickNearestPlace([ODESA_UA], 46.48572, 30.74383))}`,
    );
    expect(cityWithPlace("Київ", null)).toBe("Київ");
  });
});

describe("запрос области у геокодера", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("спрашивает Open-Meteo по имени на языке страницы и кеширует на сутки", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ results: [ODESA_UA, ODESA_LT] }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const place = await fetchCityPlace({
      name: "Odesa",
      lat: 54.50491,
      lon: 24.82078,
      lang: "uk",
    });

    expect(place?.country).toBe("Литва");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      URL,
      { next: { revalidate: number } },
    ];
    expect(url.searchParams.get("name")).toBe("Odesa");
    expect(url.searchParams.get("language")).toBe("uk");
    expect(init.next.revalidate).toBe(86400);
  });

  it("отказ или сбой геокодера дают пустую область, а не ошибку", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("", { status: 500 })),
    );
    await expect(
      fetchCityPlace({ name: "Odesa", lat: 54.5, lon: 24.8, lang: "uk" }),
    ).resolves.toBeNull();

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("offline");
      }),
    );
    await expect(
      fetchCityPlace({ name: "Odesa", lat: 54.5, lon: 24.8, lang: "uk" }),
    ).resolves.toBeNull();
  });
});
