import { describe, expect, it } from "vitest";
import { allowedTypos, nameDistance, normalizeName } from "@/services/citySearch/normalize";
import { rankResults, searchScore } from "@/services/citySearch/rank";
import { mergeCandidates } from "@/services/citySearch/merge";

describe("normalizeName", () => {
  it("strips Latin diacritics but keeps Cyrillic letters with marks", () => {
    expect(normalizeName("Klaipėda")).toBe("klaipeda");
    expect(normalizeName("Łódź")).toBe("lodz");
    expect(normalizeName("Клайпеда")).toBe("клайпеда");
    expect(normalizeName("Київ")).toBe("київ");
    expect(normalizeName("Орёл")).toBe("орел");
  });

  it("treats apostrophes, hyphens and spaces alike", () => {
    expect(normalizeName("Нью-Йорк")).toBe("нью йорк");
    expect(normalizeName("Кам’янець  Подільський")).toBe("камянець подільський");
  });
});

describe("nameDistance", () => {
  it("counts a transposition as one typo", () => {
    expect(nameDistance("kiyv", "kyiv", 1)?.whole).toBe(1);
  });

  it("finds a missing letter in a whole name", () => {
    expect(nameDistance("херсн", "херсон", 1)?.whole).toBe(1);
    expect(nameDistance("лвов", "львов", 1)?.whole).toBe(1);
  });

  it("matches the start of a longer name while it is being typed", () => {
    expect(nameDistance("хесро", "херсон", 1)?.prefix).toBe(1);
    expect(nameDistance("одес", "одеса", 1)?.prefix).toBe(0);
  });

  it("rejects names beyond the typo budget", () => {
    expect(nameDistance("лвов", "львів", 1)?.whole ?? null).toBeNull();
    expect(nameDistance("paris", "london", 1)).toBeNull();
  });

  it("follows the length thresholds of 4 and 7 letters", () => {
    expect([3, 4, 6, 7].map(allowedTypos)).toEqual([0, 1, 1, 2]);
  });
});

describe("rankResults", () => {
  const odesa = [
    { id: 1, countryCode: "US", population: 114428, typos: 0, whole: true },
    { id: 2, countryCode: "UA", population: 9000, typos: 0, whole: true },
  ];

  it("puts the person's country first among equal names", () => {
    expect(rankResults(odesa, { UA: 2.5 }).map((c) => c.id)).toEqual([2, 1]);
  });

  it("keeps population order when nothing is known about the person", () => {
    expect(rankResults(odesa, {}).map((c) => c.id)).toEqual([1, 2]);
  });

  it("does not let the country outweigh a foreign city hundreds of times larger", () => {
    const village = { id: 3, countryCode: "UA", population: 300, typos: 0, whole: true };
    const capital = { id: 4, countryCode: "IT", population: 2_800_000, typos: 0, whole: true };
    expect(rankResults([village, capital], { UA: 2.5 })[0].id).toBe(4);
  });

  it("keeps every exact match even when fuzzy matches score higher", () => {
    const fuzzy = Array.from({ length: 12 }, (_, i) => ({
      id: 100 + i,
      countryCode: "UA",
      population: 1_000_000,
      typos: 1,
      whole: true,
    }));
    const exactAbroad = { id: 7, countryCode: "LT", population: 1200, typos: 0, whole: true };
    const top = rankResults([...fuzzy, exactAbroad], { UA: 2.5 });
    expect(top).toHaveLength(10);
    expect(top.map((c) => c.id)).toContain(7);
  });

  it("penalises a typo more than an unfinished word", () => {
    const base = { countryCode: "UA", population: 1000 };
    expect(searchScore({ ...base, typos: 0, whole: false }, {})).toBeGreaterThan(
      searchScore({ ...base, typos: 1, whole: true }, {}),
    );
  });
});

describe("mergeCandidates", () => {
  it("adds places only the local index found and lifts the match from its aliases", () => {
    const geocoder = [{ id: 703448, name: "Київ", country_code: "UA", population: 2952301 }];
    const local = [
      { id: 703448, countryCode: "UA", population: 2952301, typos: 0, whole: true },
      { id: 598098, countryCode: "LT", population: 172292, typos: 1, whole: true },
    ];
    const merged = mergeCandidates("Kyiv", geocoder, local, {});
    expect(merged.map((m) => [m.id, m.whole, m.place ? "geo" : "local"])).toEqual([
      [703448, true, "geo"],
      [598098, true, "local"],
    ]);
  });

  it("drops excluded countries coming from the geocoder", () => {
    const geocoder = [{ id: 1, name: "Kherson", country_code: "RU" }];
    expect(mergeCandidates("Kherson", geocoder, [], {})).toEqual([]);
  });
});
