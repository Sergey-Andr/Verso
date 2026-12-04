import { describe, expect, it } from "vitest";
import {
  adoptGeonameId,
  readGeonameId,
  sameCity,
} from "@/app/(components)/MyCities/utils/sameCity";
import { StoredCity } from "@/app/(components)/MyCities/types";

const novoselivkaA: StoredCity = {
  cityLabel: "Novoselivka",
  country: "Україна",
  lat: 50.10771,
  lon: 35.69068,
  geonameId: 702265,
};

const novoselivkaB: StoredCity = {
  cityLabel: "Novoselivka",
  country: "Україна",
  lat: 50.15802,
  lon: 35.5804,
  geonameId: 8636041,
};

const kyivCatalog: StoredCity = {
  cityLabel: "Київ",
  country: "Україна",
  lat: 50.4501,
  lon: 30.5234,
  geonameId: 703448,
};

const kyivDevice: StoredCity = {
  cityLabel: "Київ",
  country: "Україна",
  lat: 50.458,
  lon: 30.5303,
};

const withoutId = ({ geonameId: _, ...city }: StoredCity): StoredCity => city;

describe("sameCity: номер GeoNames", () => {
  it("два одноимённых места ближе 30 км с разными номерами — разные города", () => {
    expect(sameCity(novoselivkaA, novoselivkaB)).toBe(false);
  });

  it("без номеров те же два места сливаются по прежнему правилу", () => {
    expect(sameCity(withoutId(novoselivkaA), withoutId(novoselivkaB))).toBe(
      true,
    );
  });

  it("один номер — один город при разных подписях и точках", () => {
    expect(
      sameCity(kyivCatalog, {
        cityLabel: "Kyiv",
        country: "Ukraine",
        lat: 50.45466,
        lon: 30.5238,
        geonameId: 703448,
      }),
    ).toBe(true);
  });

  it("номер только у одной стороны — сличение по 30 км и названию", () => {
    expect(sameCity(kyivCatalog, kyivDevice)).toBe(true);
    expect(
      sameCity(kyivCatalog, { ...kyivDevice, cityLabel: "Бровари" }),
    ).toBe(true);
    expect(
      sameCity(kyivCatalog, {
        ...kyivDevice,
        cityLabel: "Бровари",
        lat: 50.5112,
        lon: 30.7909,
      }),
    ).toBe(false);
  });
});

describe("readGeonameId", () => {
  it("принимает только положительное целое", () => {
    expect(readGeonameId(598098)).toBe(598098);
    expect(readGeonameId("598098")).toBe(598098);
    expect(readGeonameId(0)).toBeUndefined();
    expect(readGeonameId(-5)).toBeUndefined();
    expect(readGeonameId(1.5)).toBeUndefined();
    expect(readGeonameId("12abc")).toBeUndefined();
    expect(readGeonameId(null)).toBeUndefined();
  });
});

describe("adoptGeonameId: старая запись получает номер", () => {
  it("запись без номера, совпавшая по прежнему правилу, получает номер", () => {
    const stored = [kyivDevice];
    const next = adoptGeonameId(stored, kyivCatalog);
    expect(next).not.toBe(stored);
    expect(next[0]).toEqual({ ...kyivDevice, geonameId: 703448 });
  });

  it("без совпадения список возвращается тем же объектом", () => {
    const stored = [withoutId(novoselivkaA)];
    expect(adoptGeonameId(stored, kyivCatalog)).toBe(stored);
  });

  it("у города без номера нечего передавать", () => {
    const stored = [withoutId(kyivCatalog)];
    expect(adoptGeonameId(stored, kyivDevice)).toBe(stored);
  });

  it("номер не ставится второй записи, если он уже есть в списке", () => {
    const stored = [kyivCatalog, kyivDevice];
    expect(adoptGeonameId(stored, kyivCatalog)).toBe(stored);
  });

  it("при нескольких совпадениях номер получает только первая запись", () => {
    const stored = [kyivDevice, { ...kyivDevice, lat: 50.46 }];
    const next = adoptGeonameId(stored, kyivCatalog);
    expect(next.map((city) => city.geonameId)).toEqual([703448, undefined]);
  });
});
