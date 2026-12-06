import { afterEach, describe, expect, it, vi } from "vitest";
import { loadIndex } from "@/app/api/cities/search/nameIndex";
import {
  fetchPlaceById,
  indexedPoint,
  placePointById,
  writtenInInterface,
  nearestPlaceIdIn,
  pickNearestHit,
  resolvePlaceId,
  sameNamePlaceIdIn,
} from "@/services/placeLookup";

const index = loadIndex()!;

describe("nearestPlaceIdIn", () => {
  it("точка в центре города даёт этот город", () => {
    expect(nearestPlaceIdIn(index, 55.7068, 21.13912)).toBe(598098);
    expect(nearestPlaceIdIn(index, 50.45466, 30.5238)).toBe(703448);
  });

  it("точка вне чисел места не даёт", () => {
    expect(nearestPlaceIdIn(index, Number.NaN, 21)).toBeNull();
  });
});

describe("sameNamePlaceIdIn", () => {
  it("одноимённое место в пределах 30 км находится на любом языке каталога", () => {
    expect(sameNamePlaceIdIn(index, 46.43, 30.7, "Одеса")).toBe(698740);
    expect(sameNamePlaceIdIn(index, 46.43, 30.7, "Odesa")).toBe(698740);
  });

  it("одноимённого места рядом нет — номера нет, а не ближайший город", () => {
    expect(sameNamePlaceIdIn(index, 55.7068, 21.13912, "Нью-Йорк")).toBeNull();
    expect(sameNamePlaceIdIn(index, 54.50491, 24.82078, "Odesa")).toBeNull();
  });
});

describe("indexedPoint", () => {
  it("знает точку места из каталога и молчит о чужом номере", () => {
    const point = indexedPoint(598098);
    expect(point?.latitude).toBeCloseTo(55.71, 1);
    expect(point?.longitude).toBeCloseTo(21.14, 1);
    expect(indexedPoint(1)).toBeNull();
  });
});

describe("pickNearestHit", () => {
  it("берёт ближайший результат поиска не дальше 30 км", () => {
    const hits = [
      { id: 1, latitude: 46.48, longitude: 30.73 },
      { id: 2, latitude: 54.5, longitude: 24.82 },
    ];
    expect(pickNearestHit(hits, 54.50491, 24.82078)).toBe(2);
    expect(pickNearestHit(hits, 0, 0)).toBeNull();
  });

  it("не населённый пункт из выдачи не берётся, даже если он ближе", () => {
    const hits = [
      { id: 6300968, latitude: 46.42677, longitude: 30.67646, feature_code: "AIRP" },
      { id: 698740, latitude: 46.48572, longitude: 30.74383, feature_code: "PPLA" },
    ];
    expect(pickNearestHit(hits, 46.427, 30.677)).toBe(698740);
  });
});

describe("resolvePlaceId", () => {
  afterEach(() => vi.unstubAllGlobals());

  const ODESA_LT = { lat: 54.50491, lon: 24.82078 };
  const searchReturns = (results: unknown[]) => {
    const fetchSpy = vi.fn<(input: RequestInfo | URL) => Promise<Response>>(
      async () => new Response(JSON.stringify({ results }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchSpy);
    return fetchSpy;
  };

  it("одноимённое место из каталога находится без запроса наружу", async () => {
    const fetchSpy = searchReturns([]);
    expect(
      await resolvePlaceId({ lat: 55.7, lon: 21.13, names: ["Klaipėda"], lang: "uk" }),
    ).toBe(598098);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("деревню, которой нет в каталоге, находит поиск геокодера, а не соседний город", async () => {
    const fetchSpy = searchReturns([
      { id: 698740, latitude: 46.48572, longitude: 30.74383, feature_code: "PPLA" },
      { id: 11300817, latitude: 54.50491, longitude: 24.82078, feature_code: "PPL" },
    ]);
    expect(
      await resolvePlaceId({ ...ODESA_LT, names: ["Odesa"], lang: "uk" }),
    ).toBe(11300817);
    expect(String(fetchSpy.mock.calls[0][0])).toContain("/search?name=Odesa");
  });

  it("ни каталог, ни поиск одноимённого не нашли — ближайшее место каталога", async () => {
    searchReturns([]);
    expect(
      await resolvePlaceId({ ...ODESA_LT, names: ["Odesa"], lang: "uk" }),
    ).toBe(nearestPlaceIdIn(index, ODESA_LT.lat, ODESA_LT.lon));
  });

  it("точка без чисел номера не даёт", async () => {
    expect(
      await resolvePlaceId({ lat: Number.NaN, lon: 1, names: ["Kyiv"], lang: "uk" }),
    ).toBeNull();
  });
});

describe("writtenInInterface", () => {
  it("кириллица без латиницы — для украинского и русского, без кириллицы — для английского", () => {
    expect(writtenInInterface("Київ", "uk")).toBe(true);
    expect(writtenInInterface("Klaipėda", "uk")).toBe(false);
    expect(writtenInInterface("Клайпеда", "ru")).toBe(true);
    expect(writtenInInterface("Kyiv", "en")).toBe(true);
    expect(writtenInInterface("Київ", "en")).toBe(false);
  });
});

describe("fetchPlaceById", () => {
  afterEach(() => vi.unstubAllGlobals());

  const respond = (status: number, body: unknown) =>
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify(body), { status })),
    );

  it("отдаёт место с координатами и подписью", async () => {
    respond(200, {
      id: 598098,
      name: "Klaipėda",
      latitude: 55.7068,
      longitude: 21.13912,
      admin1: "Клайпедський повіт",
      admin1_id: 864477,
      country: "Литва",
      country_code: "LT",
    });
    const result = await fetchPlaceById(598098, "uk");
    expect(result).toEqual({
      kind: "found",
      place: {
        id: 598098,
        name: "Klaipėda",
        latitude: 55.7068,
        longitude: 21.13912,
        admin1: "Клайпедський повіт",
        admin1Id: 864477,
        country: "Литва",
        countryCode: "LT",
      },
    });
  });

  it("ответ «Location ID not found» — места нет", async () => {
    respond(400, { reason: "Location ID not found.", error: true });
    expect(await fetchPlaceById(999999999, "uk")).toEqual({ kind: "missing" });
  });

  it("сбой геокодера отличается от отсутствия места", async () => {
    respond(503, {});
    expect(await fetchPlaceById(598098, "uk")).toEqual({ kind: "unavailable" });
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("down"))));
    expect(await fetchPlaceById(598098, "uk")).toEqual({ kind: "unavailable" });
  });

  it("неположительный номер наружу не уходит", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    expect(await fetchPlaceById(0, "uk")).toEqual({ kind: "missing" });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("placePointById", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("точка места — координаты из ответа геокодера по номеру", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              id: 598098,
              name: "Klaipėda",
              latitude: 55.7068,
              longitude: 21.13912,
            }),
            { status: 200 },
          ),
      ),
    );
    expect(await placePointById(598098, "uk")).toEqual({
      lat: 55.7068,
      lon: 21.13912,
    });
  });

  it("при сбое геокодера точка берётся из каталога, отсутствующее место — нет", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 503 })));
    const fromCatalog = indexedPoint(598098)!;
    expect(await placePointById(598098, "uk")).toEqual({
      lat: fromCatalog.latitude,
      lon: fromCatalog.longitude,
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 400 })),
    );
    expect(await placePointById(598098, "uk")).toBeNull();
  });
});
