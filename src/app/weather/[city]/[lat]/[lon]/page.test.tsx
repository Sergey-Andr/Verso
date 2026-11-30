import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WeatherForecastData } from "@/types/forecast";

const fetchForecast = vi.fn();
const cookieGet = vi.fn();
const fetchCanonicalCityName = vi.fn();
const fetchCityPlace = vi.fn();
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

vi.mock("@/services/cityPlace", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/cityPlace")>()),
  fetchCityPlace: (...args: unknown[]) => fetchCityPlace(...args),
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

const paramsOf = (city: string, lat = "50.45", lon = "30.52") =>
  Promise.resolve({
    city: encodeURIComponent(city),
    country: encodeURIComponent("Україна"),
    lat,
    lon,
  });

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
  fetchCanonicalCityName.mockResolvedValue("Київ");
  fetchCityPlace.mockReset();
  fetchCityPlace.mockResolvedValue(null);
});

describe("страница города: метаданные", () => {
  it("с прогнозом отдаёт индексируемую страницу с canonical", async () => {
    fetchForecast.mockResolvedValue(forecast());

    const meta = await generateMetadata({ params });

    expect(meta.robots).toBe("index, follow");
    expect(meta.alternates?.canonical).toContain("50.45");
    expect(meta.openGraph?.title).toBeTruthy();
  });

  it("название подставлено в описание как есть, без экранирования и без пустых мест", async () => {
    fetchForecast.mockResolvedValue(forecast());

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
});

describe("страница города: одноимённые места", () => {
  const LT = { region: "Вільнюський повіт", country: "Литва" };
  const UA = { region: "Одеська область", country: "Україна" };

  it("заголовок, описание и Open Graph называют область и страну", async () => {
    fetchForecast.mockResolvedValue(forecast());
    fetchCityPlace.mockResolvedValue(LT);

    const meta = await generateMetadata({
      params: paramsOf("Odesa", "54.50491", "24.82078"),
    });

    const label = "Odesa (Вільнюський повіт, Литва)";
    expect(meta.title).toBe(`Прогноз погоди для ${label}`);
    expect(meta.description).toContain(label);
    expect(meta.openGraph?.title).toBe(meta.title);
    expect(fetchCityPlace).toHaveBeenCalledWith({
      name: "Odesa",
      lat: 54.50491,
      lon: 24.82078,
      lang: "uk",
    });
  });

  it("два одноимённых места получают разные заголовки при прежнем адресе", async () => {
    fetchForecast.mockResolvedValue(forecast());
    fetchCityPlace.mockResolvedValueOnce(LT).mockResolvedValueOnce(UA);

    const lt = await generateMetadata({
      params: paramsOf("Odesa", "54.50491", "24.82078"),
    });
    const ua = await generateMetadata({
      params: paramsOf("Одеса", "46.48572", "30.74383"),
    });

    expect(lt.title).not.toBe(ua.title);
    expect(String(lt.alternates?.canonical)).toMatch(
      /\/uk\/.+\/Odesa\/54\.50491\/24\.82078$/,
    );
  });

  it("геокодер промолчал — заголовок прежний, без скобок", async () => {
    fetchForecast.mockResolvedValue(forecast());

    const meta = await generateMetadata({ params });

    expect(meta.title).toBe("Прогноз погоди для Київ");
  });

  it("подпись места уходит в тело страницы на обеих разметках", async () => {
    fetchForecast.mockResolvedValue(forecast());
    fetchCityPlace.mockResolvedValue(LT);
    fetchCanonicalCityName.mockResolvedValue("Odesa");

    const desktop = await WeatherContent({
      params: paramsOf("Odesa", "54.50491", "24.82078"),
    });
    cookieGet.mockReturnValue({ value: "mobile" });
    const mobile = await WeatherContent({
      params: paramsOf("Odesa", "54.50491", "24.82078"),
    });

    expect(desktop.props.place).toBe("Вільнюський повіт, Литва");
    expect(mobile.props.place).toBe("Вільнюський повіт, Литва");
  });
});

describe("страница города: разбор адреса", () => {
  it("нечисловые координаты дают 404, а не запрос прогноза", async () => {
    await expect(
      WeatherContent({ params: paramsOf("Київ", "широта", "долгота") }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(notFound).toHaveBeenCalled();
    expect(fetchForecast).not.toHaveBeenCalled();
  });

  it("координаты вне глобуса дают 404", async () => {
    await expect(
      WeatherContent({ params: paramsOf("Київ", "91", "30.52") }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    await expect(
      WeatherContent({ params: paramsOf("Київ", "50.45", "181") }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("пустое или неправдоподобно длинное имя города даёт 404", async () => {
    await expect(
      WeatherContent({ params: paramsOf("   ") }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    await expect(
      WeatherContent({ params: paramsOf("а".repeat(81)) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("чужое имя при верных координатах уводит на канонический адрес", async () => {
    fetchCanonicalCityName.mockResolvedValue("Клайпеда");

    await expect(
      WeatherContent({ params: paramsOf("Klaipeda", "55.7068", "21.13912") }),
    ).rejects.toThrow(/NEXT_REDIRECT/);

    expect(redirect).toHaveBeenCalledWith(
      expect.stringContaining(encodeURIComponent("Клайпеда")),
    );
  });

  it("разница в регистре и дефисах каноническим именем не считается", async () => {
    fetchCanonicalCityName.mockResolvedValue("Кам'янець-Подільський");
    fetchForecast.mockResolvedValue(forecast());

    const el = await WeatherContent({
      params: paramsOf("камянець подільський"),
    });

    expect(redirect).not.toHaveBeenCalled();
    expect(el.type).toBe(DesktopPage);
  });

  it("молчание геокодера оставляет страницу как есть", async () => {
    fetchCanonicalCityName.mockResolvedValue(null);
    fetchForecast.mockResolvedValue(forecast());

    const el = await WeatherContent({ params: paramsOf("Klaipeda") });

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

describe("страница города: точка GPS в адресе", () => {
  it("адрес с точкой датчика уводит на огрублённый, не спрашивая геокодер", async () => {
    fetchForecast.mockResolvedValue(forecast());

    await expect(
      WeatherContent({ params: paramsOf("Київ", "50.4471234", "30.5238123") }),
    ).rejects.toThrow("NEXT_REDIRECT:");

    expect(redirect).toHaveBeenCalledWith(
      expect.stringMatching(/\/50\.45\/30\.52$/),
    );
    expect(fetchCanonicalCityName).not.toHaveBeenCalled();
    expect(fetchForecast).not.toHaveBeenCalled();
  });

  it("метаданные адреса с точкой датчика тоже уводят, а не запрашивают прогноз", async () => {
    await expect(
      generateMetadata({ params: paramsOf("Київ", "50.4471234", "30.5238123") }),
    ).rejects.toThrow("NEXT_REDIRECT:");
    expect(fetchForecast).not.toHaveBeenCalled();
  });

  it("точка города из каталога остаётся в адресе как есть", async () => {
    fetchForecast.mockResolvedValue(forecast());

    await generateMetadata({ params: paramsOf("Київ", "50.45466", "30.5238") });

    expect(redirect).not.toHaveBeenCalled();
  });
});
