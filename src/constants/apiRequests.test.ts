import { describe, expect, it } from "vitest";
import { CITIES } from "@/constants/apiRequests";
import catalog from "../../public/cities.json";

const KM_PER_DEGREE = 111;
const MAX_KM = 3;

describe("CITIES: номер GeoNames", () => {
  it("у каждого города номер из каталога, и место каталога рядом с точкой", () => {
    for (const city of CITIES) {
      const entry = catalog.cities.find((item) => item.id === city.geonameId);
      expect(entry, city.id).toBeDefined();
      const midLat = (city.lat * Math.PI) / 180;
      const km = Math.hypot(
        (city.lat - Number(entry!.lat)) * KM_PER_DEGREE,
        (city.lon - Number(entry!.lon)) * KM_PER_DEGREE * Math.cos(midLat),
      );
      expect(km, city.id).toBeLessThan(MAX_KM);
    }
  });
});
