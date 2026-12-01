import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WeatherForecastData } from "@/types/forecast";

const fetchForecast = vi.fn();
const cookieGet = vi.fn();
const fetchCanonicalCityName = vi.fn();
const fetchPlaceById = vi.fn();
const indexedPoint = vi.fn();
const notFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
const redirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

vi.mock("@/services/forecast", () => ({
  fetchForecast: (...args: unknown[]) => fetchForecast(...args),
  readForecastFreshness: () => ({ fetchedAt: Date.now(), stale: false }),
  ForecastUnavailableError: class extends Error {},
}));

vi.mock("@/services/cityAddress", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/cityAddress")>()),
  fetchCanonicalCityName: (...args: unknown[]) => fetchCanonicalCityName(...args),
}));

vi.mock("@/services/placeLookup", () => ({
  fetchPlaceById: (...args: unknown[]) => fetchPlaceById(...args),
  indexedPoint: (...args: unknown[]) => indexedPoint(...args),
}));

vi.mock("next/navigation", () => ({
  notFound: () => notFound(),
  redirect: (url: string) => redirect(url),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: cookieGet }),
  headers: async () => new Headers(),
}));

vi.mock("../../../../../../i18n.server", async () => {
  const { createInstance } = await import("i18next");
  const { default: uk } = await import("@/locales/uk/translation.json");
  const i18n = createInstance();
  await i18n.init({
    lng: "uk",
    initImmediate: false,
    resources: { uk: { translation: uk } },
  });
  return {
    useTranslation: async () => ({ t: i18n.getFixedT("uk"), i18n }),
  };
});

const DesktopPage = () => null;
const MobilePage = () => null;
const Unavailable = () => null;

vi.mock("@/app/(pages)/Home/page.desktop", () => ({ default: DesktopPage }));
vi.mock("@/app/(pages)/Home/page.mobile", () => ({ default: MobilePage }));
vi.mock("@/app/(components)/WeatherUnavailable", () => ({ default: Unavailable }));

const { default: WeatherContent, generateMetadata } = await import("./page");

const TODAY = "2026-06-21";

const forecast = (): WeatherForecastData =>
  ({
    [TODAY]: {
      date: TODAY,
      utcOffsetSeconds: 10800,
      timezone: "Europe/Kyiv",
      lat: 50.45,
      lon: 30.52,
      maxTemperature: 26,
      minTemperature: 15,
      feelsLike: Array.from({ length: 24 }, () => 20),
      windSpeed: Array.from({ length: 24 }, () => 3),
    },
  }) as unknown as WeatherForecastData;

const KYIV = {
  id: 703448,
  name: "Київ",
  latitude: 50.45466,
  longitude: 30.5238,
  admin1: "Київ",
  country: "Україна",
};
const ODESA_LT = {
  id: 11300817,
  name: "Odesa",
  latitude: 54.50491,
  longitude: 24.82078,
  admin1: "Вільнюський повіт",
  country: "Литва",
};
const ODESA_UA = {
  id: 698740,
  name: "Одеса",
  latitude: 46.47747,
  longitude: 30.73262,
  admin1: "Одеська область",
  country: "Україна",
};
const KLAIPEDA = {
  id: 598098,
  name: "Klaipėda",
  latitude: 55.7068,
  longitude: 21.13912,
  admin1: "Клайпедський повіт",
  country: "Литва",
};

const found = (place: typeof KYIV) => ({ kind: "found", place });

const paramsOf = (city: string, place = "703448") =>
  Promise.resolve({ city: encodeURIComponent(city), place });

const params = paramsOf("Київ");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(`${TODAY}T09:00:00Z`));
  fetchForecast.mockReset();
  cookieGet.mockReset();
  notFound.mockClear();
  redirect.mockClear();
  cookieGet.mockReturnValue(undefined);
  fetchCanonicalCityName.mockReset();
  fetchCanonicalCityName.mockResolvedValue(null);
  fetchPlaceById.mockReset();
  fetchPlaceById.mockResolvedValue(found(KYIV));
  indexedPoint.mockReset();
  indexedPoint.mockReturnValue(null);
});

describe("страница города: метаданные", () => {
  it("с прогнозом отдаёт индексируемую страницу, canonical — название и номер места", async () => {
    fetchForecast.mockResolvedValue(forecast());

    const meta = await generateMetadata({ params });

    expect(meta.robots).toBe("index, follow");
    expect(String(meta.alternates?.canonical)).toMatch(/\/uk\/.+\/703448$/);
    expect(String(meta.alternates?.canonical)).not.toContain("50.45");
    expect(meta.openGraph?.title).toBeTruthy();
  });

  it("название подставлено в описание как есть, без экранирования и без пустых мест", async () => {
    fetchForecast.mockResolvedValue(forecast());
    fetchPlaceById.mockResolvedValue(
      found({ ...KYIV, name: "Кам'янець-Подільський", admin1: null }),
    );

    const meta = await generateMetadata({
      params: paramsOf("Кам'янець-Подільський"),
    });

    expect(meta.title).toContain("Кам'янець-Подільський");
    expect(meta.description).toContain("Кам'янець-Подільський");
    expect(String(meta.description)).not.toContain("{{");
    expect(String(meta.title)).not.toContain("&#39;");
  });

  it("при отказе провайдера не падает, а закрывает страницу от индексации", async () => {
    fetchForecast.mockRejectedValue(new Error("provider down"));

    const meta = await generateMetadata({ params });

    expect(meta.robots).toBe("noindex, follow");
    expect(meta.openGraph).toBeUndefined();
  });

  it("пустой прогноз считается отказом, а не сутками без погоды", async () => {
    fetchForecast.mockResolvedValue({});

    const meta = await generateMetadata({ params });

    expect(meta.robots).toBe("noindex, follow");
  });

  it("hreflang ведёт на адрес с названием места на языке альтернативы", async () => {
    fetchForecast.mockResolvedValue(forecast());
    fetchPlaceById.mockImplementation(async (_id: number, code: string) =>
      found({ ...KYIV, name: { uk: "Київ", ru: "Киев", en: "Kyiv" }[code]! }),
    );

    const meta = await generateMetadata({ params });
    const languages = meta.alternates?.languages as Record<string, string>;

    expect(decodeURIComponent(languages.ru)).toMatch(/\/ru\/погода\/Киев\/703448$/);
    expect(languages.en).toMatch(/\/en\/weather\/Kyiv\/703448$/);
    expect(decodeURIComponent(languages["x-default"])).toMatch(/\/uk\/погода\/Київ\/703448$/);
  });
});

describe("страница города: место по номеру", () => {
  it("прогноз считается по точке места GeoNames, а не по чему-либо из адреса", async () => {
    fetchForecast.mockResolvedValue(forecast());

    await WeatherContent({ params });

    expect(fetchPlaceById).toHaveBeenCalledWith(703448, "uk");
    expect(fetchForecast).toHaveBeenCalledWith({ lat: 50.45466, lon: 30.5238 });
  });

  it("несуществующий номер даёт 404 без запроса прогноза", async () => {
    fetchPlaceById.mockResolvedValue({ kind: "missing" });

    await expect(WeatherContent({ params })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(fetchForecast).not.toHaveBeenCalled();
  });

  it("геокодер недоступен — точка берётся из каталога, страница открывается без подписи места", async () => {
    fetchPlaceById.mockResolvedValue({ kind: "unavailable" });
    indexedPoint.mockReturnValue({ latitude: 50.45, longitude: 30.52 });
    fetchCanonicalCityName.mockResolvedValue("Київ");
    fetchForecast.mockResolvedValue(forecast());

    const el = await WeatherContent({ params });

    expect(fetchForecast).toHaveBeenCalledWith({ lat: 50.45, lon: 30.52 });
    expect(el.type).toBe(DesktopPage);
    expect(el.props.place).toBeUndefined();
  });

  it("геокодер недоступен и места нет в каталоге — экран недоступности, а не 404", async () => {
    fetchPlaceById.mockResolvedValue({ kind: "unavailable" });

    const el = await WeatherContent({ params: paramsOf("Odesa", "11300817") });

    expect(el.type).toBe(Unavailable);
    expect(el.props.city).toBe("Odesa");
  });
});

describe("страница города: одноимённые места", () => {
  it("заголовок, описание и Open Graph называют область и страну места по номеру", async () => {
    fetchForecast.mockResolvedValue(forecast());
    fetchPlaceById.mockResolvedValue(found(ODESA_LT));

    const meta = await generateMetadata({ params: paramsOf("Odesa", "11300817") });

    const label = "Odesa (Вільнюський повіт, Литва)";
    expect(meta.title).toBe(`Прогноз погоди для ${label}`);
    expect(meta.description).toContain(label);
    expect(meta.openGraph?.title).toBe(meta.title);
  });

  it("два одноимённых места — разные заголовки и разные адреса", async () => {
    fetchForecast.mockResolvedValue(forecast());
    fetchPlaceById
      .mockResolvedValueOnce(found(ODESA_LT))
      .mockResolvedValueOnce(found(ODESA_UA));

    const lt = await generateMetadata({ params: paramsOf("Odesa", "11300817") });
    const ua = await generateMetadata({ params: paramsOf("Одеса", "698740") });

    expect(lt.title).not.toBe(ua.title);
    expect(String(lt.alternates?.canonical)).toMatch(/\/uk\/.+\/Odesa\/11300817$/);
    expect(String(ua.alternates?.canonical)).toMatch(/\/698740$/);
  });

  it("подпись места уходит в тело страницы на обеих разметках", async () => {
    fetchForecast.mockResolvedValue(forecast());
    fetchPlaceById.mockResolvedValue(found(ODESA_LT));

    const desktop = await WeatherContent({ params: paramsOf("Odesa", "11300817") });
    cookieGet.mockReturnValue({ value: "mobile" });
    const mobile = await WeatherContent({ params: paramsOf("Odesa", "11300817") });

    expect(desktop.props.place).toBe("Вільнюський повіт, Литва");
    expect(mobile.props.place).toBe("Вільнюський повіт, Литва");
  });
});

describe("страница города: разбор адреса", () => {
  it("номер не числом даёт 404, а не запрос наружу", async () => {
    for (const bad of ["50.45", "abc", "0", "-5", "12345678901"]) {
      await expect(
        WeatherContent({ params: paramsOf("Київ", bad) }),
        bad,
      ).rejects.toThrow("NEXT_NOT_FOUND");
    }
    expect(fetchPlaceById).not.toHaveBeenCalled();
    expect(fetchForecast).not.toHaveBeenCalled();
  });

  it("пустое или неправдоподобно длинное имя города даёт 404", async () => {
    await expect(WeatherContent({ params: paramsOf("   ") })).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
    await expect(
      WeatherContent({ params: paramsOf("а".repeat(81)) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("название места по номеру на языке страницы — каноническое, чужое имя уводит на него", async () => {
    await expect(
      WeatherContent({ params: paramsOf("Kyiv") }),
    ).rejects.toThrow(/NEXT_REDIRECT/);

    expect(redirect).toHaveBeenCalledWith(
      expect.stringMatching(new RegExp(`${encodeURIComponent("Київ")}/703448$`)),
    );
    expect(fetchCanonicalCityName).not.toHaveBeenCalled();
  });

  it("название места латиницей — каноническое имя спрашивается у обратного геокодирования по точке места", async () => {
    fetchPlaceById.mockResolvedValue(found(KLAIPEDA));
    fetchCanonicalCityName.mockResolvedValue("Клайпеда");

    await expect(
      WeatherContent({ params: paramsOf("Klaipeda", "598098") }),
    ).rejects.toThrow(/NEXT_REDIRECT/);

    expect(fetchCanonicalCityName).toHaveBeenCalledWith({
      lat: 55.7068,
      lon: 21.13912,
      lang: "uk",
    });
    expect(redirect).toHaveBeenCalledWith(
      expect.stringMatching(new RegExp(`${encodeURIComponent("Клайпеда")}/598098$`)),
    );
  });

  it("разница в регистре и дефисах каноническим именем не считается", async () => {
    fetchPlaceById.mockResolvedValue(
      found({ ...KYIV, name: "Кам'янець-Подільський" }),
    );
    fetchForecast.mockResolvedValue(forecast());

    const el = await WeatherContent({ params: paramsOf("камянець подільський") });

    expect(redirect).not.toHaveBeenCalled();
    expect(el.type).toBe(DesktopPage);
  });

  it("молчание обратного геокодирования оставляет страницу как есть", async () => {
    fetchPlaceById.mockResolvedValue(found(KLAIPEDA));
    fetchForecast.mockResolvedValue(forecast());

    const el = await WeatherContent({ params: paramsOf("Клайпеда", "598098") });

    expect(redirect).not.toHaveBeenCalled();
    expect(el.type).toBe(DesktopPage);
  });
});

describe("страница города: тело", () => {
  it("десктоп по умолчанию", async () => {
    fetchForecast.mockResolvedValue(forecast());

    const el = await WeatherContent({ params });

    expect(el.type).toBe(DesktopPage);
  });

  it("мобильная разметка по cookie устройства", async () => {
    fetchForecast.mockResolvedValue(forecast());
    cookieGet.mockReturnValue({ value: "mobile" });

    const el = await WeatherContent({ params });

    expect(el.type).toBe(MobilePage);
  });

  it("при отказе провайдера показывает экран недоступности, а не пятисотит", async () => {
    fetchForecast.mockRejectedValue(new Error("provider down"));

    const el = await WeatherContent({ params });

    expect(el.type).toBe(Unavailable);
    expect(el.props.city).toBe("Київ");
  });

  it("пустой прогноз тоже ведёт на экран недоступности", async () => {
    fetchForecast.mockResolvedValue({});

    const el = await WeatherContent({ params });

    expect(el.type).toBe(Unavailable);
  });
});
