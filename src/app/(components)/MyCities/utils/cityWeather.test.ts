import { describe, expect, it } from "vitest";
import { cityWeatherFromSummary } from "@/app/(components)/MyCities/utils/cityWeather";
import { StoredCity } from "@/app/(components)/MyCities/types";

const kyiv: StoredCity = {
  cityLabel: "Київ",
  country: "Україна",
  lat: 50.45,
  lon: 30.52,
};

const summary = {
  weatherCode: 3,
  temperature: 21.7,
  timezone: "Europe/Kyiv",
  utcOffsetSeconds: 10800,
};

describe("cityWeatherFromSummary", () => {
  it("полная сводка даёт состояние с данными", () => {
    const result = cityWeatherFromSummary(kyiv, summary);

    expect(result.status).toBe("ready");
    expect(result).toMatchObject({ weatherCode: 3, temperature: 21.7 });
  });

  it("нулевой код погоды — это данные, а не пропуск", () => {
    expect(
      cityWeatherFromSummary(kyiv, { ...summary, weatherCode: 0 }).status,
    ).toBe("ready");
  });

  it("нулевая температура — это данные, а не пропуск", () => {
    expect(
      cityWeatherFromSummary(kyiv, { ...summary, temperature: 0 }).status,
    ).toBe("ready");
  });

  it("сводка без кода погоды считается ошибкой", () => {
    expect(
      cityWeatherFromSummary(kyiv, { ...summary, weatherCode: undefined })
        .status,
    ).toBe("error");
  });

  it("сводка без температуры считается ошибкой", () => {
    expect(
      cityWeatherFromSummary(kyiv, { ...summary, temperature: null }).status,
    ).toBe("error");
  });

  it("нечисловые значения не проходят за данные", () => {
    expect(
      cityWeatherFromSummary(kyiv, { ...summary, temperature: NaN }).status,
    ).toBe("error");
    expect(
      cityWeatherFromSummary(kyiv, { ...summary, weatherCode: "3" }).status,
    ).toBe("error");
  });

  it("без часового пояса день и ночь не угадываются", () => {
    const result = cityWeatherFromSummary(kyiv, {
      ...summary,
      utcOffsetSeconds: undefined,
    });

    expect(result).toMatchObject({ status: "ready", isNight: false });
  });
});
