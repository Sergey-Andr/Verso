import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactElement } from "react";
import type { WeatherForecastData } from "@/types/forecast";
import { FIRST_CITY, LATEST_CITY, USER_AGENT } from "@/constants";

const fetchForecast = vi.fn();
const fetchCityPlace = vi.fn();
const cookieValues = new Map<string, string>();

vi.mock("@/services/forecast", () => ({
  fetchForecast: (...args: unknown[]) => fetchForecast(...args),
  readForecastFreshness: () => ({ fetchedAt: Date.now(), stale: false }),
}));

vi.mock("@/services/cityPlace", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/cityPlace")>()),
  fetchCityPlace: (...args: unknown[]) => fetchCityPlace(...args),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      cookieValues.has(name) ? { value: cookieValues.get(name) } : undefined,
  }),
  headers: async () => new Headers(),
}));

vi.mock("@/../i18n.server", async () => {
  const { createInstance } = await import("i18next");
  const i18n = createInstance();
  await i18n.init({ lng: "uk", initImmediate: false, resources: {} });
  return { useTranslation: async () => ({ t: i18n.getFixedT("uk"), i18n }) };
});

const DesktopPage = () => null;
const MobilePage = () => null;

vi.mock("@/app/(pages)/Home/page.desktop", () => ({ default: DesktopPage }));
vi.mock("@/app/(pages)/Home/page.mobile", () => ({ default: MobilePage }));
vi.mock("@/app/(components)/CityLabelSync", () => ({ default: () => null }));
vi.mock("@/app/(components)/WeatherUnavailable", () => ({
  default: () => null,
}));

const { default: Page } = await import("./page");

const forecast = { "2026-11-30": {} } as unknown as WeatherForecastData;

type PageProps = { place?: string; weather: WeatherForecastData };

const weatherPageOf = (tree: ReactElement) =>
  (tree.props as { children: ReactElement<PageProps>[] }).children[1];

beforeEach(() => {
  cookieValues.clear();
  fetchForecast.mockReset();
  fetchForecast.mockResolvedValue(forecast);
  fetchCityPlace.mockReset();
});

describe("главная: подпись места у текущего города", () => {
  it("спрашивает область тем же способом, что страница города, на обеих разметках", async () => {
    cookieValues.set(
      LATEST_CITY,
      JSON.stringify({ cityLabel: "Odesa", lat: 54.50491, lon: 24.82078 }),
    );
    fetchCityPlace.mockResolvedValue({
      region: "Вільнюський повіт",
      country: "Литва",
    });

    const desktop = weatherPageOf(await Page());
    cookieValues.set(USER_AGENT, "mobile");
    const mobile = weatherPageOf(await Page());

    expect(fetchCityPlace).toHaveBeenCalledWith({
      name: "Odesa",
      lat: 54.50491,
      lon: 24.82078,
      lang: "uk",
    });
    expect(desktop.type).toBe(DesktopPage);
    expect(desktop.props.place).toBe("Вільнюський повіт, Литва");
    expect(mobile.type).toBe(MobilePage);
    expect(mobile.props.place).toBe("Вільнюський повіт, Литва");
  });

  it("геокодер промолчал — главная без подписи, но с погодой", async () => {
    cookieValues.set(
      FIRST_CITY,
      JSON.stringify({ cityEn: "Kyiv", lat: 50.45, lon: 30.52 }),
    );
    fetchCityPlace.mockResolvedValue(null);

    const page = weatherPageOf(await Page());

    expect(page.props.place).toBeUndefined();
    expect(page.props.weather).toBe(forecast);
  });
});
