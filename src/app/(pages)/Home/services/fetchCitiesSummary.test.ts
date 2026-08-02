import { beforeEach, describe, expect, it, vi } from "vitest";
import { isUsableCitySummary } from "@/app/(pages)/Home/services/fetchCitiesSummary";

const usable = {
  city: "Київ",
  lat: 50.45,
  lon: 30.52,
  weatherCode: 3,
  temperature: 18,
};

describe("isUsableCitySummary", () => {
  it("город с погодой годится", () => {
    expect(isUsableCitySummary(usable)).toBe(true);
  });

  it("ответ об ошибке провайдера городом не считается", () => {
    expect(isUsableCitySummary({ city: "kyiv", error: true })).toBe(false);
  });

  it("город без кода погоды или температуры не рисуется", () => {
    expect(isUsableCitySummary({ ...usable, weatherCode: undefined })).toBe(false);
    expect(isUsableCitySummary({ ...usable, temperature: undefined })).toBe(false);
    expect(isUsableCitySummary({ ...usable, temperature: NaN })).toBe(false);
    expect(isUsableCitySummary({ ...usable, lat: null })).toBe(false);
  });

  it("мусор вместо объекта не проходит", () => {
    expect(isUsableCitySummary(null)).toBe(false);
    expect(isUsableCitySummary("Київ")).toBe(false);
  });
});

describe("fetchCitiesSummary", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  const load = async () =>
    (await import("@/app/(pages)/Home/services/fetchCitiesSummary"))
      .fetchCitiesSummary;

  it("отсеивает города, по которым провайдер не ответил", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          body: [usable, { city: "kharkiv", error: true }],
        }),
      })),
    );

    const result = await (await load())("uk");

    expect(result).toHaveLength(1);
    expect(result[0].city).toBe("Київ");
    vi.unstubAllGlobals();
  });

  it("полный отказ даёт пустой список, а не список без погоды", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ body: [{ city: "kyiv", error: true }] }),
      })),
    );

    expect(await (await load())("uk")).toEqual([]);
    vi.unstubAllGlobals();
  });

  it("обрыв сети не роняет вызов", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("offline");
      }),
    );

    expect(await (await load())("uk")).toEqual([]);
    vi.unstubAllGlobals();
  });
});
