import { describe, expect, it } from "vitest";
import { loadIndex } from "@/app/api/cities/search/nameIndex";
import {
  FALLBACK_FIRST_CITY,
  firstCityPlaceId,
} from "@/middleware/firstCity/firstCity";

const index = loadIndex()!;

describe("номер места у города первого захода", () => {
  it("город по IP получает номер одноимённого места каталога", () => {
    expect(
      firstCityPlaceId(index, { lat: 55.7068, lon: 21.13912, cityEn: "Klaipeda" }),
    ).toBe(598098);
  });

  it("название, которого нет в каталоге, даёт ближайшее место", () => {
    expect(
      firstCityPlaceId(index, { lat: 50.45466, lon: 30.5238, cityEn: "Nowhere" }),
    ).toBe(703448);
  });

  it("запасной город первого захода тоже получает номер", () => {
    expect(firstCityPlaceId(index, FALLBACK_FIRST_CITY)).toBeGreaterThan(0);
  });

  it("без каталога номера нет", () => {
    expect(firstCityPlaceId(null, FALLBACK_FIRST_CITY)).toBeUndefined();
  });
});
