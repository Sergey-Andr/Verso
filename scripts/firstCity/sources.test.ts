import { describe, expect, it } from "vitest";
import type { Place } from "@/middleware/firstCity/ipCityTable";
import {
  cidrToRange,
  dbIpRow,
  geoLiteBlockRow,
  geoLiteLocationRow,
  mergeRanges,
  splitCsv,
} from "./sources.ts";

const n = (x: number) => BigInt(x);
const place = (city: string): Place => ({
  country: "UA",
  city,
  lat: 1,
  lon: 2,
});

describe("разбор строк источников", () => {
  it("делит CSV с кавычками и запятыми внутри", () => {
    expect(
      splitCsv(
        '1.0.0.0,1.0.0.255,OC,AU,Queensland,"South, ""Brisbane""",-27.4,153',
      ),
    ).toEqual([
      "1.0.0.0",
      "1.0.0.255",
      "OC",
      "AU",
      "Queensland",
      'South, "Brisbane"',
      "-27.4",
      "153",
    ]);
  });

  it("берёт из DB-IP город без района в скобках и пропускает строки без страны", () => {
    const row = dbIpRow(
      '193.0.6.0,193.0.7.255,EU,NL,"North Holland","Amsterdam (Amsterdam-Centrum)",52.3717,4.8852',
    );
    expect(row?.family).toBe("v4");
    expect(row?.range.place).toEqual({
      country: "NL",
      city: "Amsterdam",
      lat: 52.3717,
      lon: 4.8852,
    });
    expect(dbIpRow("0.0.0.0,0.255.255.255,ZZ,ZZ,,,0,0")).toBeNull();
    expect(
      dbIpRow(
        "2000::,2000:ffff:ffff:ffff:ffff:ffff:ffff:ffff,EU,CH,Fribourg,Murten/Morat,46.9219,7.16595",
      )?.family,
    ).toBe("v6");
  });

  it("переводит сеть CIDR в диапазон", () => {
    expect(cidrToRange("2.21.92.0/29")).toEqual({
      family: "v4",
      start: n(0x02155c00),
      end: n(0x02155c07),
    });
    const v6 = cidrToRange("2001:4b0::/64");
    expect(v6?.family).toBe("v6");
    expect(v6!.end - v6!.start).toBe((BigInt(1) << BigInt(64)) - BigInt(1));
  });

  it("читает GeoLite2 по колонкам официального формата и отбрасывает сети без города", () => {
    const location = geoLiteLocationRow(
      '598098,en,EU,Europe,LT,Lithuania,KL,"Klaipėda County",,,Klaipėda,,Europe/Vilnius,1',
    );
    expect(location).toEqual(["598098", { country: "LT", city: "Klaipėda" }]);
    const countryOnly = geoLiteLocationRow(
      "597427,en,EU,Europe,LT,Lithuania,,,,,,,Europe/Vilnius,1",
    );
    expect(countryOnly).toBeNull();

    const cities = new Map([location!]);
    const block = geoLiteBlockRow(
      "85.232.128.0/19,598098,597427,,0,0,91001,55.7158,21.111,20,0",
      cities,
    );
    expect(block?.range.place).toEqual({
      country: "LT",
      city: "Klaipėda",
      lat: 55.7158,
      lon: 21.111,
    });
    expect(
      geoLiteBlockRow(
        "85.232.160.0/19,597427,597427,,0,0,,55.4167,24,1000,0",
        cities,
      ),
    ).toBeNull();
  });
});

describe("сведение GeoLite2 и DB-IP", () => {
  it("берёт GeoLite2, где у него есть город, и заполняет дыры из DB-IP", () => {
    const geoLite = [
      { start: n(10), end: n(19), place: place("A") },
      { start: n(40), end: n(49), place: place("B") },
    ];
    const dbIp = [
      { start: n(0), end: n(29), place: place("x") },
      { start: n(30), end: n(59), place: place("y") },
    ];
    const merged = mergeRanges(geoLite, dbIp).map((r) => [
      Number(r.start),
      Number(r.end),
      r.place.city,
    ]);
    expect(merged).toEqual([
      [0, 9, "x"],
      [10, 19, "A"],
      [20, 29, "x"],
      [30, 39, "y"],
      [40, 49, "B"],
      [50, 59, "y"],
    ]);
  });

  it("сохраняет сети GeoLite2 там, где DB-IP молчит, и склеивает соседние одинаковые", () => {
    const geoLite = [{ start: n(100), end: n(109), place: place("A") }];
    const dbIp = [
      { start: n(0), end: n(4), place: place("x") },
      { start: n(5), end: n(9), place: place("x") },
    ];
    const merged = mergeRanges(geoLite, dbIp).map((r) => [
      Number(r.start),
      Number(r.end),
      r.place.city,
    ]);
    expect(merged).toEqual([
      [0, 9, "x"],
      [100, 109, "A"],
    ]);
  });

  it("без GeoLite2 отдаёт DB-IP как есть", () => {
    const dbIp = [{ start: n(0), end: n(9), place: place("x") }];
    expect(mergeRanges([], dbIp).map((r) => r.place.city)).toEqual(["x"]);
  });
});
