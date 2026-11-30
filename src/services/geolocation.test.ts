import { describe, expect, it, vi } from "vitest";
import { findCitiesByName } from "@/services/geolocation";

const klaipeda = {
  id: 598098,
  name: "Klaipėda",
  latitude: 55.7068,
  longitude: 21.13912,
  country_code: "LT",
  country: "Литва",
  admin1: "Клайпедський повіт",
  population: 172292,
};

describe("findCitiesByName", () => {
  it("fetches a place only the local index found and keeps its geocoder card", async () => {
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        calls.push(String(url));
        if (String(url).includes("/v1/search")) return Response.json({});
        if (String(url).includes("/api/cities/search"))
          return Response.json({
            candidates: [{ id: 598098, countryCode: "LT", population: 172292, typos: 1, whole: true }],
            affinity: { LT: 2 },
          });
        if (String(url).includes("/v1/get?id=598098")) return Response.json(klaipeda);
        return new Response("", { status: 404 });
      }),
    );
    const found = await findCitiesByName("Klaipda", "uk");
    expect(found.map((c) => c.id)).toEqual([598098]);
    expect(calls.some((u) => u.includes("normalize-city"))).toBe(false);
  });

  it("falls back to the geocoder alone when the local search is down", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        String(url).includes("/v1/search")
          ? Response.json({ results: [klaipeda] })
          : new Response("", { status: 500 }),
      ),
    );
    const found = await findCitiesByName("Klaipėda", "uk");
    expect(found.map((c) => c.id)).toEqual([598098]);
  });

  it("does not wait for the translator because of an untranslated region", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        String(url).includes("/v1/search")
          ? Response.json({
              results: [
                {
                  ...klaipeda,
                  name: "Одеса",
                  country: "Україна",
                  country_code: "UA",
                  admin1: "Одеська Область",
                  admin2: "Odeskyi Raion",
                },
              ],
            })
          : new Response("", { status: 500 }),
      ),
    );
    const [odesa] = await findCitiesByName("Одеса", "uk");
    expect(odesa.needTranslate).toBe(false);
  });
});
