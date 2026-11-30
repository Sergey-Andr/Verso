import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { translatePlaceNames } from "@/services/aiTranslate";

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

const answer = (names: Record<string, string | null>) => () =>
  Promise.resolve(new Response(JSON.stringify({ names }), { status: 200 }));

describe("translatePlaceNames", () => {
  it("первым обращением стирает кеш старого перевода, не читая его", async () => {
    store.set("ai_tr_v2:uk", JSON.stringify({ "Odesa|Литва|Тракай": { city: "Острава", ts: 1 } }));
    store.set("ai_tr_single_v1:uk", "{}");
    store.set("my-cities", "[]");
    fetchMock.mockImplementation(answer({ g11300817: "Одеса" }));

    const names = await translatePlaceNames(
      [{ name: "Odesa", lat: 54.50491, lon: 24.82078, geonameId: 11300817, countryCode: "LT" }],
      "uk",
    );

    expect(names.get("g11300817")).toBe("Одеса");
    expect(store.has("ai_tr_v2:uk")).toBe(false);
    expect(store.has("ai_tr_single_v1:uk")).toBe(false);
    expect(store.has("my-cities")).toBe(true);
  });

  it("второй раз в сеть не идёт, отказ модели тоже помнит", async () => {
    fetchMock.mockImplementation(answer({ g1: "Шяуляй", g2: null }));
    const places = [
      { name: "Šiauliai", lat: 55.93, lon: 23.31, geonameId: 1 },
      { name: "Tăuții de Sus", lat: 47.7, lon: 23.6, geonameId: 2 },
    ];

    await translatePlaceNames(places, "uk");
    const again = await translatePlaceNames(places, "uk");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(again.get("g1")).toBe("Шяуляй");
    expect(again.has("g2")).toBe(false);
  });

  it("место без номера кеширует по названию и стране, без координат", async () => {
    fetchMock.mockImplementation(answer({ "Klaipėda|Литва": "Клайпеда" }));

    await translatePlaceNames(
      [{ name: "Klaipėda", lat: 55.71234567, lon: 21.12345678, country: "Литва" }],
      "uk",
    );

    expect(store.get("place_names_v1:uk")).not.toContain("55.71");
  });

  it("для языков без перевода в сеть не ходит", async () => {
    expect((await translatePlaceNames([{ name: "X", lat: 1, lon: 2 }], "en")).size).toBe(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
