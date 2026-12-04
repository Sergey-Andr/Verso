import { describe, expect, it } from "vitest";
import {
  decodeIpCityTable,
  encodeIpCityTable,
  lookupPlace,
  type Place,
  type PlaceRange,
} from "@/middleware/firstCity/ipCityTable";
import {
  FALLBACK_FIRST_CITY,
  firstCityFor,
} from "@/middleware/firstCity/firstCity";

const v4 = (ip: string) =>
  BigInt(ip.split(".").reduce((acc, part) => acc * 256 + Number(part), 0));

const v6 = (prefix: string) =>
  prefix
    .split(":")
    .concat(Array(8 - prefix.split(":").length).fill("0"))
    .reduce(
      (acc, g) => (acc << BigInt(16)) | BigInt(parseInt(g, 16)),
      BigInt(0),
    );

const klaipeda: Place = {
  country: "LT",
  city: "Klaipėda",
  lat: 55.7021,
  lon: 21.1394,
};
const kyiv: Place = { country: "UA", city: "Kyiv", lat: 50.4504, lon: 30.5245 };
const lviv: Place = { country: "UA", city: "Lviv", lat: 49.8397, lon: 24.0297 };

const range = (start: bigint, end: bigint, place: Place): PlaceRange => ({
  start,
  end,
  place,
});

const table = decodeIpCityTable(
  encodeIpCityTable({
    v4: [
      range(v4("85.232.128.0"), v4("85.232.159.255"), klaipeda),
      range(v4("91.215.68.0"), v4("91.215.68.255"), kyiv),
      range(v4("91.215.69.0"), v4("91.215.69.255"), kyiv),
      range(v4("91.215.70.0"), v4("91.215.70.255"), lviv),
    ],
    v6: [
      range(
        v6("2a02:2378"),
        v6("2a02:2378:ffff:ffff:ffff:ffff:ffff:ffff"),
        kyiv,
      ),
      range(v6("2a02:2379"), v6("2a02:2379:0:0:ffff:ffff:ffff:ffff"), lviv),
    ],
    sources: ["test"],
    builtAt: "2026-11-30",
  }),
);

describe("таблица IP → город первого захода", () => {
  it("находит город по адресу внутри диапазона IPv4", () => {
    expect(lookupPlace(table, "85.232.139.161")).toEqual(klaipeda);
    expect(lookupPlace(table, "91.215.68.156")).toEqual(kyiv);
    expect(lookupPlace(table, "91.215.70.1")).toEqual(lviv);
  });

  it("не придумывает город для адреса между диапазонами и после последнего", () => {
    expect(lookupPlace(table, "85.232.160.0")).toBeNull();
    expect(lookupPlace(table, "1.1.1.1")).toBeNull();
    expect(lookupPlace(table, "91.215.71.0")).toBeNull();
  });

  it("находит город по IPv6 и по IPv4, записанному как IPv6", () => {
    expect(lookupPlace(table, "2a02:2378:1000::1")).toEqual(kyiv);
    expect(lookupPlace(table, "2a02:2379::5")).toEqual(lviv);
    expect(lookupPlace(table, "2a02:2379:0:1::5")).toBeNull();
    expect(lookupPlace(table, "::ffff:85.232.139.161")).toEqual(klaipeda);
  });

  it("на мусорный адрес отвечает пустотой, а не ошибкой", () => {
    expect(lookupPlace(table, "garbage")).toBeNull();
    expect(lookupPlace(table, "")).toBeNull();
  });

  it("сохраняет источники в заголовке файла", () => {
    expect(table.sources).toEqual(["test"]);
  });
});

describe("выбор первого города", () => {
  it("отдаёт город из таблицы в виде cookie first-enter", () => {
    expect(firstCityFor(table, "85.232.139.161")).toEqual({
      lat: 55.7021,
      lon: 21.1394,
      cityEn: "Klaipėda",
      country: "LT",
    });
  });

  it("без таблицы, без адреса или без города в таблице не выбирает ничего", () => {
    expect(firstCityFor(null, "85.232.139.161")).toBeNull();
    expect(firstCityFor(table, null)).toBeNull();
    expect(firstCityFor(table, "10.0.0.1")).toBeNull();
  });

  it("запасной город — первый из списка городов", () => {
    expect(FALLBACK_FIRST_CITY.cityEn).toBe("kyiv");
  });
});
