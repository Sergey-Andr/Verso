import { describe, expect, it } from "vitest";
import { countryAt, loadIndex, searchNames } from "@/app/api/cities/search/nameIndex";
import { countryByIp, loadIpTable } from "@/app/api/cities/search/ipCountry";
import { parseIp } from "@/app/api/cities/search/ipAddress";
import {
  affinityBonus,
  countryAffinity,
  languageRegions,
  savedWeight,
} from "@/app/api/cities/search/countryAffinity";
import timezoneCountries from "@/app/api/cities/search/timezoneCountries.json";

const index = loadIndex();
const ipTable = loadIpTable();
const zones = timezoneCountries.zones as Record<string, string>;

describe("local name index", () => {
  it("is present in the repository", () => {
    expect(index).not.toBeNull();
    expect(ipTable).not.toBeNull();
  });

  it.each([
    ["Херсн", 706448],
    ["Khersn", 706448],
    ["Адеса", 698740],
    ["Лвов", 702550],
    ["Kiyv", 703448],
    ["Klaipda", 598098],
    ["Vilnus", 593116],
  ])("finds %s despite the typo", (query, id) => {
    expect(searchNames(index!, query)[0].id).toBe(id);
  });

  it.each([
    ["Клайпеда", 598098],
    ["Kharkov", 706483],
    ["Кривой Рог", 703845],
  ])("finds %s by a name the geocoder does not search in this language", (query, id) => {
    expect(searchNames(index!, query)[0].id).toBe(id);
  });

  it("leaves two-letter queries to the geocoder", () => {
    expect(searchNames(index!, "Хе")).toEqual([]);
  });

  it("maps a point to the country of the nearest place", () => {
    expect(countryAt(index!, 55.7, 21.14)).toBe("LT");
    expect(countryAt(index!, 46.63, 32.61)).toBe("UA");
  });
});

describe("country by IP", () => {
  it("parses IPv4, IPv6 and mapped addresses", () => {
    expect(parseIp("::ffff:91.215.68.156")).toEqual(parseIp("91.215.68.156"));
    expect(parseIp("2a02:2378::1")?.kind).toBe("v6");
    expect(parseIp("garbage")).toBeNull();
  });

  it("returns no country for private ranges", () => {
    expect(countryByIp(ipTable!, "10.0.0.1")).toBeNull();
  });

  it("resolves a known Ukrainian address", () => {
    expect(countryByIp(ipTable!, "91.215.68.156")).toBe("UA");
  });
});

describe("countryAffinity", () => {
  const base = {
    signals: {},
    ipCountry: null,
    acceptLanguage: null,
    timeZones: zones,
    countryAt: () => null,
  };

  it("reads only explicit regions from Accept-Language", () => {
    expect(languageRegions("uk-UA,uk;q=0.9,ru;q=0.8,en-US;q=0.7")).toEqual(["UA", "US"]);
    expect(languageRegions("uk,ru")).toEqual([]);
  });

  it("maps old time zone names too", () => {
    expect(countryAffinity({ ...base, signals: { timeZone: "Europe/Kiev" } })).toEqual({ UA: affinityBonus(1) });
  });

  it("keeps a country with more evidence above one with less, however much both have", () => {
    const evidence = [0.5, 1, 2.5, 3, 3.5, 4.5, 5];
    const bonuses = evidence.map(affinityBonus);
    for (let i = 1; i < bonuses.length; i += 1) expect(bonuses[i]).toBeGreaterThan(bonuses[i - 1]);
    expect(affinityBonus(10)).toBeLessThan(2.5);
  });

  it("puts the country a person lives in above the country of their saved cities", () => {
    const affinity = countryAffinity({
      ...base,
      ipCountry: "LT",
      acceptLanguage: "uk-UA,uk;q=0.9",
      signals: {
        timeZone: "Europe/Vilnius",
        device: { lat: 0, lon: 0 },
        savedPlaces: [{ lat: 1, lon: 1 }, { lat: 1, lon: 2 }, { lat: 1, lon: 3 }],
        latest: { lat: 1, lon: 1 },
      },
      countryAt: (p) => (p.lat === 0 ? "LT" : "UA"),
    });
    expect(affinity.LT).toBeGreaterThan(affinity.UA);
    expect(affinity.UA).toBeGreaterThan(0);
  });

  it("raises a country more for more saved cities in it, without a step", () => {
    expect(savedWeight(0)).toBe(0);
    expect(savedWeight(2)).toBeGreaterThan(savedWeight(1));
    expect(savedWeight(5)).toBeGreaterThan(savedWeight(2));
    expect(savedWeight(50)).toBeLessThan(1);
  });

  it("does not let saved cities alone decide the country", () => {
    const affinity = countryAffinity({
      ...base,
      ipCountry: "LT",
      signals: { timeZone: "Europe/Vilnius", savedPlaces: [{ lat: 1, lon: 1 }] },
      countryAt: () => "UA",
    });
    expect(affinity.LT).toBeGreaterThan(affinity.UA);
  });
});

describe("POST /api/cities/search", () => {
  it("finds a misspelled city and reports the country of the caller's IP", async () => {
    const { POST } = await import("@/app/api/cities/search/route");
    const { NextRequest } = await import("next/server");
    const req = new NextRequest("http://localhost/api/cities/search", {
      method: "POST",
      headers: { "x-forwarded-for": "91.215.68.156", "accept-language": "uk-UA,uk;q=0.9" },
      body: JSON.stringify({ q: "Хесрон", signals: { timeZone: "Europe/Kiev" } }),
    });
    const body = await (await POST(req)).json();
    expect(body.affinity.UA).toBeCloseTo(affinityBonus(2.5));
    expect(body.candidates[0].id).toBe(706448);
  });

  it("answers an empty query without failing, which warms the index", async () => {
    const { POST } = await import("@/app/api/cities/search/route");
    const { NextRequest } = await import("next/server");
    const req = new NextRequest("http://localhost/api/cities/search", {
      method: "POST",
      body: JSON.stringify({ q: "" }),
    });
    const body = await (await POST(req)).json();
    expect(body).toEqual({ candidates: [], affinity: {}, indexReady: true });
  });
});
