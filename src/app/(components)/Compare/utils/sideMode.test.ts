import { describe, expect, it } from "vitest";
import { SideFacts } from "@/app/(components)/Compare/utils/compareModel";
import {
  classifySide,
  describeSide,
  modifiersOf,
  seasonOf,
  windBand,
} from "@/app/(components)/Compare/utils/sideMode";

const side = (patch: Partial<SideFacts>): SideFacts => ({
  weatherCode: 0,
  temperature: 20,
  windSpeed: 10,
  isNight: false,
  ...patch,
});

const JULY = new Date(Date.UTC(2026, 6, 15));
const APRIL = new Date(Date.UTC(2026, 3, 15));
const JANUARY = new Date(Date.UTC(2026, 0, 15));

describe("сезон стороны", () => {
  it("считается по месяцу в северном полушарии", () => {
    expect(seasonOf(50, JANUARY)).toBe("winter");
    expect(seasonOf(50, APRIL)).toBe("warming");
    expect(seasonOf(50, JULY)).toBe("summer");
    expect(seasonOf(50, new Date(Date.UTC(2026, 9, 15)))).toBe("cooling");
  });

  it("переворачивается в южном полушарии", () => {
    expect(seasonOf(-33, JULY)).toBe("winter");
    expect(seasonOf(-33, JANUARY)).toBe("summer");
  });
});

describe("режим стороны зависит от сезона", () => {
  it("одна и та же температура читается по-разному в апреле и в июле", () => {
    const facts = side({
      weatherCode: 2,
      temperature: 16,
      apparentTemperature: 16,
    });

    expect(classifySide(facts, "warming")).toBe("warm");
    expect(classifySide(facts, "summer")).toBe("brisk");
  });

  it("зимой плюс восемь — уже тепло", () => {
    const facts = side({
      weatherCode: 2,
      temperature: 8,
      apparentTemperature: 8,
    });

    expect(classifySide(facts, "winter")).toBe("warm");
    expect(classifySide(facts, "summer")).toBe("chilly");
  });
});

describe("режим стороны", () => {
  it("херсонская жара: тридцать при ощущаемых тридцати шести — пекло", () => {
    const facts = side({
      temperature: 30,
      apparentTemperature: 36,
      windNow: 3,
      humidity: 75,
    });

    expect(classifySide(facts, "summer")).toBe("scorch");
  });

  it("злое солнце делает пеклом и то, что не дотянуло по градусам", () => {
    const facts = side({ temperature: 29, apparentTemperature: 29 });

    expect(classifySide(facts, "summer")).toBe("beach");
    expect(classifySide({ ...facts, uvIndexMax: 9 }, "summer")).toBe("scorch");
  });

  it("клайпедская прохлада: двадцать при ветре — свежо, но гулять", () => {
    const facts = side({
      weatherCode: 2,
      temperature: 20,
      apparentTemperature: 19,
      windNow: 18,
    });

    expect(classifySide(facts, "summer")).toBe("brisk");
  });

  it("небо делит сухой день на ясный, серый и туманный", () => {
    const cool = {
      temperature: 12,
      apparentTemperature: 12,
      windNow: 5,
    };

    expect(classifySide(side({ ...cool, weatherCode: 0 }), "cooling")).toBe(
      "crisp",
    );
    expect(classifySide(side({ ...cool, weatherCode: 3 }), "cooling")).toBe(
      "overcast",
    );
    expect(classifySide(side({ ...cool, weatherCode: 45 }), "cooling")).toBe(
      "fog",
    );
    expect(classifySide(side({ ...cool, weatherCode: 2 }), "cooling")).toBe(
      "brisk",
    );
  });

  it("дождь делится на морось, дождь и ливень", () => {
    const wet = { temperature: 10, apparentTemperature: 10 };

    expect(classifySide(side({ ...wet, weatherCode: 53 }), "cooling")).toBe(
      "drizzle",
    );
    expect(classifySide(side({ ...wet, weatherCode: 63 }), "cooling")).toBe(
      "wet",
    );
    expect(classifySide(side({ ...wet, weatherCode: 81 }), "cooling")).toBe(
      "downpour",
    );
  });

  it("ледяной дождь идёт впереди слякоти, а сильный ветер — впереди полосы тепла", () => {
    expect(
      classifySide(side({ weatherCode: 66, temperature: 0 }), "cooling"),
    ).toBe("ice");
    expect(
      classifySide(
        side({
          weatherCode: 1,
          temperature: 14,
          apparentTemperature: 14,
          windNow: 40,
        }),
        "cooling",
      ),
    ).toBe("windy");
  });

  it("пляж требует ясного неба и слабого ветра", () => {
    const clear = side({
      temperature: 27,
      apparentTemperature: 27,
      windNow: 8,
    });

    expect(classifySide(clear, "summer")).toBe("beach");
    expect(classifySide({ ...clear, windNow: 25 }, "summer")).toBe("warm");
    expect(classifySide({ ...clear, weatherCode: 3 }, "summer")).toBe("warm");
  });

  it("пляжа не бывает вне лета", () => {
    const facts = side({
      temperature: 27,
      apparentTemperature: 27,
      windNow: 8,
    });

    expect(classifySide(facts, "warming")).toBe("warm");
  });

  it("осадки у нуля дают слякоть, а не снег и не дождь", () => {
    expect(
      classifySide(side({ weatherCode: 71, temperature: 0 }), "winter"),
    ).toBe("slush");
    expect(
      classifySide(side({ weatherCode: 71, temperature: -4 }), "winter"),
    ).toBe("snow");
    expect(
      classifySide(side({ weatherCode: 61, temperature: 12 }), "cooling"),
    ).toBe("wet");
  });

  it("мороз, ночь и гроза перебивают остальное", () => {
    expect(
      classifySide(
        side({ temperature: -12, apparentTemperature: -18 }),
        "winter",
      ),
    ).toBe("frost");
    expect(classifySide(side({ isNight: true }), "summer")).toBe("night");
    expect(
      classifySide(side({ weatherCode: 95, isNight: true }), "summer"),
    ).toBe("storm");
  });
});

describe("модификаторы", () => {
  it("полосы ветра считаются по ветру сейчас, а не по суточному максимуму", () => {
    expect(windBand(side({ windSpeed: 40, windNow: 3 }))).toBe("calm");
    expect(windBand(side({ windNow: 12 }))).toBe("light");
    expect(windBand(side({ windNow: 25 }))).toBe("noticeable");
    expect(windBand(side({ windNow: 40 }))).toBe("strong");
  });

  it("без ощущаемой температуры разрыв не выдумывается", () => {
    expect(modifiersOf(side({})).feelsGap).toBeNull();
    expect(
      modifiersOf(side({ temperature: 30, apparentTemperature: 36 })).feelsGap,
    ).toBe(6);
  });

  it("душно — это влажность вместе с ощущением выше факта", () => {
    expect(
      modifiersOf(
        side({ temperature: 28, apparentTemperature: 33, humidity: 80 }),
      ).muggy,
    ).toBe(true);
    expect(
      modifiersOf(
        side({ temperature: 28, apparentTemperature: 26, humidity: 80 }),
      ).muggy,
    ).toBe(false);
  });

  it("размах дня и тёплая ночь считаются только по известным крайним", () => {
    const wide = modifiersOf(side({ tempMin: 14, tempMax: 27 }));
    expect(wide.wideRange).toBe(true);
    expect(wide.warmNight).toBe(false);

    const sultry = modifiersOf(side({ tempMin: 24, tempMax: 31 }));
    expect(sultry.warmNight).toBe(true);

    expect(modifiersOf(side({})).wideRange).toBe(false);
  });
});

describe("описание стороны целиком", () => {
  it("собирает сезон, режим и модификаторы по одной стороне", () => {
    const reading = describeSide(
      side({
        latitude: 46.6,
        temperature: 30,
        apparentTemperature: 36,
        windNow: 3,
        uvIndexMax: 9,
        humidity: 75,
        tempMin: 24,
        tempMax: 33,
      }),
      JULY,
    );

    expect(reading.season).toBe("summer");
    expect(reading.mode).toBe("scorch");
    expect(reading.feels).toBe(36);
    expect(reading.modifiers.wind).toBe("calm");
    expect(reading.modifiers.harshSun).toBe(true);
    expect(reading.modifiers.warmNight).toBe(true);
  });
});
