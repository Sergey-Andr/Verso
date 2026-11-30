import { describe, expect, it } from "vitest";
import {
  latestCityValue,
  parseLatestCity,
} from "@/app/(components)/MyCities/utils/latestCity";

const klaipeda = {
  cityLabel: "Клайпеда",
  country: "Литва",
  lat: 55.71722,
  lon: 21.1175,
};

describe("cookie последнего города", () => {
  it("номер места проходит через запись и чтение", () => {
    const raw = latestCityValue({ ...klaipeda, geonameId: 598098 });
    expect(parseLatestCity(JSON.parse(raw))).toEqual({
      ...klaipeda,
      geonameId: 598098,
    });
  });

  it("язык подписи пишется рядом с номером, чтобы не спрашивать название повторно", () => {
    const raw = JSON.parse(
      latestCityValue({ ...klaipeda, geonameId: 598098, labelLang: "ru" }),
    );
    expect(raw).toMatchObject({ geonameId: 598098, labelLang: "ru" });
    expect(JSON.parse(latestCityValue(klaipeda))).not.toHaveProperty("labelLang");
  });

  it("место без номера пишется без поля", () => {
    expect(JSON.parse(latestCityValue(klaipeda))).not.toHaveProperty(
      "geonameId",
    );
  });

  it("старая cookie без номера читается как раньше", () => {
    expect(
      parseLatestCity({ cityEn: "kyiv", country: "UA", lat: "50.45", lon: "30.52" }),
    ).toEqual({ cityLabel: "kyiv", country: "UA", lat: 50.45, lon: 30.52 });
  });

  it("испорченный номер отбрасывается", () => {
    expect(
      parseLatestCity({ ...klaipeda, geonameId: "abc" }),
    ).not.toHaveProperty("geonameId");
  });
});
