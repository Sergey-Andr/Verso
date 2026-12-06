import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { translatePlaceNames, withPlaceName } from "@/services/aiTranslate";

const store = new Map<string, string>();
const localStorageStub = {
  get length() {
    return store.size;
  },
  key: (i: number) => [...store.keys()][i] ?? null,
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

const fetchMock = vi.fn();

beforeEach(() => {
  store.clear();
  fetchMock.mockReset();
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", localStorageStub);
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => vi.unstubAllGlobals());

const answer = (names: Record<string, string | null>, regions: Record<string, string | null> = {}) => () =>
  Promise.resolve(new Response(JSON.stringify({ names, regions }), { status: 200 }));

describe("translatePlaceNames", () => {
  it("стирает браузерные кеши прежних переводов и не трогает остальное", async () => {
    store.set("ai_tr_v2:uk", "{}");
    store.set("ai_tr_single_v1:uk", "{}");
    store.set("place_names_v1:uk", "{}");
    store.set("my-cities", "[]");
    fetchMock.mockImplementation(answer({ g11300817: "Одеса" }));

    const labels = await translatePlaceNames(
      [{ name: "Odesa", lat: 54.50491, lon: 24.82078, geonameId: 11300817, countryCode: "LT" }],
      "uk",
    );

    expect(labels.names.get("g11300817")).toBe("Одеса");
    expect([...store.keys()]).toEqual(["my-cities"]);
  });

  it("отдаёт название и область, отказ модели не подставляет", async () => {
    fetchMock.mockImplementation(answer({ g1: "Шяуляй", g2: null }, { "858787": "Мазовецьке воєводство" }));
    const labels = await translatePlaceNames(
      [
        { name: "Šiauliai", lat: 55.93, lon: 23.31, geonameId: 1 },
        { name: "Tăuții de Sus", lat: 47.7, lon: 23.6, geonameId: 2 },
      ],
      "uk",
    );

    expect(labels.names.get("g1")).toBe("Шяуляй");
    expect(labels.names.has("g2")).toBe(false);
    expect(labels.regions.get(858787)).toBe("Мазовецьке воєводство");
  });

  it("одно место в списке дважды уходит на сервер один раз", async () => {
    fetchMock.mockImplementation(answer({}));
    const place = { name: "Warsaw", lat: 41.2, lon: -85.8, geonameId: 4927854 };
    await translatePlaceNames([place, place], "uk");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).places).toHaveLength(1);
  });

  it("для языков без перевода в сеть не ходит", async () => {
    expect((await translatePlaceNames([{ name: "X", lat: 1, lon: 2 }], "en")).names.size).toBe(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("withPlaceName", () => {
  it("подставляет и название, и область по номеру области", () => {
    const item = { city: "Warsaw", lat: 52.2, lon: 21, geonameId: 756135, admin: "Masovian Voivodeship", adminId: 858787 };
    const out = withPlaceName(item, {
      names: new Map([["g756135", "Варшава"]]),
      regions: new Map([[858787, "Мазовецьке воєводство"]]),
    });
    expect(out).toMatchObject({ city: "Варшава", admin: "Мазовецьке воєводство" });
  });

  it("без перевода возвращает тот же объект", () => {
    const item = { city: "Kyiv", lat: 50.45, lon: 30.52 };
    expect(withPlaceName(item, { names: new Map(), regions: new Map() })).toBe(item);
  });
});
