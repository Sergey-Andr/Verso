import { afterEach, describe, expect, it, vi } from "vitest";
import { loadIndex } from "@/app/api/cities/search/nameIndex";
import {
  fetchPlaceById,
  indexedPoint,
  nearestPlaceIdIn,
  pickNearestHit,
} from "@/services/placeLookup";

const index = loadIndex()!;

describe("nearestPlaceIdIn", () => {
  it("точка в центре города даёт этот город", () => {
    expect(nearestPlaceIdIn(index, 55.7068, 21.13912)).toBe(598098);
    expect(nearestPlaceIdIn(index, 50.45466, 30.5238)).toBe(703448);
  });

  it("одноимённое место в пределах 30 км важнее просто ближайшего", () => {
    expect(nearestPlaceIdIn(index, 46.43, 30.7, "Одеса")).toBe(698740);
    expect(nearestPlaceIdIn(index, 46.43, 30.7, "Odesa")).toBe(698740);
  });

  it("название, которого рядом нет, не мешает найти ближайшее место", () => {
    expect(nearestPlaceIdIn(index, 55.7068, 21.13912, "Нью-Йорк")).toBe(598098);
  });

  it("точка вне чисел места не даёт", () => {
    expect(nearestPlaceIdIn(index, Number.NaN, 21)).toBeNull();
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
      country: "Литва",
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
        country: "Литва",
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
