import { describe, expect, it } from "vitest";
import { collectOwnCountries, rankByOwnCountries } from "@/services/ownCountries";

const odessa = [
  { name: "Одеса", country_code: "US", country: "США" },
  { name: "Одеса", country_code: "UA", country: "Україна" },
  { name: "Одеса", country_code: "US", country: "США" },
];

describe("rankByOwnCountries", () => {
  it("keeps the geocoder order when nothing is known about the person", () => {
    expect(rankByOwnCountries(odessa, collectOwnCountries([]))).toEqual(odessa);
  });

  it("moves cities of the person's country first by code", () => {
    const own = collectOwnCountries([{ countryCode: "ua" }]);
    expect(rankByOwnCountries(odessa, own).map((c) => c.country_code)).toEqual([
      "UA",
      "US",
      "US",
    ]);
  });

  it("matches by country name when an old saved city has no code", () => {
    const own = collectOwnCountries([{ country: " україна " }]);
    expect(rankByOwnCountries(odessa, own)[0].country_code).toBe("UA");
  });

  it("keeps the geocoder order inside each group", () => {
    const own = collectOwnCountries([{ countryCode: "US" }]);
    expect(rankByOwnCountries(odessa, own)).toEqual([odessa[0], odessa[2], odessa[1]]);
  });
});
