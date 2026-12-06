import { describe, expect, it, vi } from "vitest";
import { completePlace, nearestPlace } from "./resolvePlace";
import { readPlace } from "./readPlace";

const geocoderAnswer = (results: unknown[]) =>
  vi.fn(async () => new Response(JSON.stringify({ results }), { status: 200 })) as unknown as typeof fetch;

describe("nearestPlace", () => {
  it("предпочитает населённый пункт ближайшему объекту другого типа", () => {
    const found = nearestPlace(
      [
        { id: 1, latitude: 55.7, longitude: 21.13, feature_code: "ADM2" },
        { id: 2, latitude: 55.71, longitude: 21.14, feature_code: "PPLA" },
      ],
      55.7,
      21.13,
    );
    expect(found?.id).toBe(2);
  });

  it("дальше тридцати километров место не считает найденным", () => {
    expect(nearestPlace([{ id: 1, latitude: 56.5, longitude: 21.13, feature_code: "PPL" }], 55.7, 21.13)).toBeNull();
  });
});

describe("completePlace", () => {
  it("место из поиска не ищет повторно", async () => {
    const fetcher = geocoderAnswer([]);
    const out = await completePlace(
      { key: "g1", name: "Odesa", lat: 54.5, lon: 24.8, countryCode: "LT", featureCode: "PPL" },
      fetcher,
    );
    expect(fetcher).not.toHaveBeenCalled();
    expect(out.geonameId).toBeUndefined();
  });

  it("дополняет место данными геокодера и не шлёт ему точку человека", async () => {
    const fetcher = geocoderAnswer([
      { id: 598098, latitude: 55.7068, longitude: 21.13912, feature_code: "PPLA", country_code: "LT", population: 158541, admin1: "Klaipėda County", admin1_id: 864477 },
    ]);
    const out = await completePlace(
      { key: "Klaipėda|LT", name: "Klaipėda", lat: 55.71234567, lon: 21.12345678 },
      fetcher,
    );
    expect(out).toMatchObject({
      geonameId: 598098,
      countryCode: "LT",
      featureCode: "PPLA",
      admin: "Klaipėda County",
      adminId: 864477,
    });
    expect(String((fetcher as any).mock.calls[0][0])).not.toContain("55.71");
  });

  it("не нашёл место — отдаёт его как было", async () => {
    const place = { key: "x", name: "Nowhere", lat: 1.123456, lon: 2.654321 };
    expect(await completePlace(place, geocoderAnswer([]))).toEqual(place);
  });
});

describe("readPlace", () => {
  it("отбрасывает место без ключа или названия", () => {
    expect(readPlace({ key: "a", lat: 1, lon: 2 })).toBeNull();
    expect(readPlace({ name: "X" })).toBeNull();
  });

  it("читает номер области и не берёт неизвестные поля", () => {
    const place = readPlace({ key: "a", name: "X", adminId: "864485", admin: "Vilnius", pointIsPlace: true });
    expect(place).toMatchObject({ adminId: 864485, admin: "Vilnius" });
    expect(place).not.toHaveProperty("pointIsPlace");
  });
});
