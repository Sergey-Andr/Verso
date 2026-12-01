import { beforeEach, describe, expect, it, vi } from "vitest";

const fetchCanonicalCityName = vi.fn();
const fetchPlaceById = vi.fn();
const indexedPoint = vi.fn();
const notFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
const redirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

vi.mock("@/services/cityAddress", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/cityAddress")>()),
  fetchCanonicalCityName: (...args: unknown[]) => fetchCanonicalCityName(...args),
}));

vi.mock("@/services/placeLookup", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/placeLookup")>()),
  fetchPlaceById: (...args: unknown[]) => fetchPlaceById(...args),
  indexedPoint: (...args: unknown[]) => indexedPoint(...args),
}));

vi.mock("next/navigation", () => ({
  notFound: () => notFound(),
  redirect: (url: string) => redirect(url),
}));

vi.mock("@/../i18n.server", () => ({
  useTranslation: async () => ({ i18n: { language: "uk" } }),
}));

const { default: PlaceAddressLayout } = await import("./layout");

const KYIV = {
  id: 703448,
  name: "Київ",
  latitude: 50.45466,
  longitude: 30.5238,
  admin1: "Місто Київ",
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
const CHILD = "page";

const render = (city: string, place = "703448") =>
  PlaceAddressLayout({
    children: CHILD,
    params: Promise.resolve({ city: encodeURIComponent(city), place }),
  });

beforeEach(() => {
  notFound.mockClear();
  redirect.mockClear();
  fetchCanonicalCityName.mockReset();
  fetchCanonicalCityName.mockResolvedValue(null);
  fetchPlaceById.mockReset();
  fetchPlaceById.mockResolvedValue(found(KYIV));
  indexedPoint.mockReset();
  indexedPoint.mockReturnValue(null);
});

describe("адрес страницы города проверяется до границы загрузки", () => {
  it("адрес с каноническим названием отдаёт страницу как есть", async () => {
    expect(await render("Київ")).toBe(CHILD);
    expect(redirect).not.toHaveBeenCalled();
  });

  it("номер не числом и пустое название дают 404 без запроса наружу", async () => {
    for (const [city, place] of [
      ["Київ", "50.45"],
      ["Київ", "0"],
      ["   ", "703448"],
    ]) {
      await expect(render(city, place)).rejects.toThrow("NEXT_NOT_FOUND");
    }
    expect(fetchPlaceById).not.toHaveBeenCalled();
  });

  it("несуществующий номер — 404", async () => {
    fetchPlaceById.mockResolvedValue({ kind: "missing" });
    await expect(render("Київ", "999999999")).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("название места по номеру на языке страницы — каноническое, чужое имя уводит на него", async () => {
    await expect(render("Kyiv")).rejects.toThrow(/NEXT_REDIRECT/);

    expect(redirect).toHaveBeenCalledWith(
      expect.stringMatching(new RegExp(`${encodeURIComponent("Київ")}/703448$`)),
    );
    expect(fetchCanonicalCityName).not.toHaveBeenCalled();
  });

  it("название места латиницей — каноническое имя спрашивается у обратного геокодирования по точке места", async () => {
    fetchPlaceById.mockResolvedValue(found(KLAIPEDA));
    fetchCanonicalCityName.mockResolvedValue("Клайпеда");

    await expect(render("Klaipeda", "598098")).rejects.toThrow(/NEXT_REDIRECT/);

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

    expect(await render("камянець подільський")).toBe(CHILD);
    expect(redirect).not.toHaveBeenCalled();
  });

  it("молчание обратного геокодирования оставляет адрес как есть", async () => {
    fetchPlaceById.mockResolvedValue(found(KLAIPEDA));

    expect(await render("Клайпеда", "598098")).toBe(CHILD);
    expect(redirect).not.toHaveBeenCalled();
  });

  it("геокодер недоступен — имя сверяется по точке каталога, страница не закрывается", async () => {
    fetchPlaceById.mockResolvedValue({ kind: "unavailable" });
    indexedPoint.mockReturnValue({ latitude: 50.45, longitude: 30.52 });

    expect(await render("Київ")).toBe(CHILD);
    expect(fetchCanonicalCityName).toHaveBeenCalledWith({
      lat: 50.45,
      lon: 30.52,
      lang: "uk",
    });
  });
});
