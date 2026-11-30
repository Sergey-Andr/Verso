import { describe, expect, it } from "vitest";
import table from "@/utils/warmSeason.json";
import {
  countryOfTimezone,
  dateKeyAt,
  roundTemperature,
  shownTemperature,
  temperatureRounding,
  warmSeasonOf,
} from "@/utils/displayTemperature";

type Window = { from: string; to: string };

const windowOf = (country: string): Window =>
  (table.countries as unknown as Record<string, Window>)[country];

const shiftDay = (monthDay: string, days: number): string => {
  const date = new Date(`2026-${monthDay}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(5, 10);
};

const roundingOn = (place: object, monthDay: string) =>
  temperatureRounding({ ...place, dateKey: `2026-${monthDay}` });

describe("тёплый сезон страны из таблицы", () => {
  it("у Киева и Вильнюса лежит рядом с примером пользователя: середина весны — конец сентября", () => {
    for (const country of ["UA", "LT"]) {
      const { from, to } = windowOf(country);
      expect(from >= "04-05" && from <= "04-30").toBe(true);
      expect(to >= "09-25" && to <= "10-15").toBe(true);
    }
  });

  it("Киев: накануне начала вниз, с первого дня вверх, после последнего снова вниз", () => {
    const kyiv = { timezone: "Europe/Kyiv", latitude: 50.45 };
    const { from, to } = windowOf("UA");
    expect(roundingOn(kyiv, shiftDay(from, -1))).toBe("down");
    expect(roundingOn(kyiv, from)).toBe("up");
    expect(roundingOn(kyiv, to)).toBe("up");
    expect(roundingOn(kyiv, shiftDay(to, 1))).toBe("down");
  });

  it("Вильнюс: те же границы по своей строке таблицы", () => {
    const vilnius = { timezone: "Europe/Vilnius", latitude: 54.69 };
    const { from, to } = windowOf("LT");
    expect(roundingOn(vilnius, shiftDay(from, -1))).toBe("down");
    expect(roundingOn(vilnius, from)).toBe("up");
    expect(roundingOn(vilnius, to)).toBe("up");
    expect(roundingOn(vilnius, shiftDay(to, 1))).toBe("down");
  });

  it("южное полушарие: в Сиднее январь тёплый, июль холодный", () => {
    const sydney = { timezone: "Australia/Sydney", latitude: -33.87 };
    expect(roundingOn(sydney, "01-15")).toBe("up");
    expect(roundingOn(sydney, "07-15")).toBe("down");
  });

  it("тропическая страна тёплая круглый год", () => {
    const singapore = { timezone: "Asia/Singapore", latitude: 1.29 };
    expect(warmSeasonOf(singapore)).toEqual({ always: true });
    expect(roundingOn(singapore, "01-15")).toBe("up");
    expect(roundingOn(singapore, "07-15")).toBe("up");
  });

  it("время суток не участвует: правило зависит только от даты и страны", () => {
    const kyiv = { timezone: "Europe/Kyiv", latitude: 50.45 };
    expect(roundingOn(kyiv, "07-15")).toBe("up");
    expect(roundingOn(kyiv, "01-15")).toBe("down");
  });
});

describe("страна без данных — пример пользователя по полушарию", () => {
  it("Словакии нет в таблице: вверх с 15 апреля по 30 сентября", () => {
    expect((table.countries as Record<string, unknown>).SK).toBeUndefined();
    const bratislava = { countryCode: "SK", latitude: 48.15 };
    expect(roundingOn(bratislava, "04-14")).toBe("down");
    expect(roundingOn(bratislava, "04-15")).toBe("up");
    expect(roundingOn(bratislava, "09-30")).toBe("up");
    expect(roundingOn(bratislava, "10-01")).toBe("down");
  });

  it("неизвестное место южнее экватора — тот же пример со сдвигом на полгода", () => {
    const somewhere = { latitude: -20 };
    expect(roundingOn(somewhere, "10-14")).toBe("down");
    expect(roundingOn(somewhere, "10-15")).toBe("up");
    expect(roundingOn(somewhere, "03-31")).toBe("up");
    expect(roundingOn(somewhere, "04-01")).toBe("down");
  });
});

describe("страна по часовому поясу", () => {
  it("знает и новое, и старое имя киевского пояса", () => {
    expect(countryOfTimezone("Europe/Kyiv")).toBe("UA");
    expect(countryOfTimezone("Europe/Kiev")).toBe("UA");
    expect(countryOfTimezone(undefined)).toBeNull();
  });
});

describe("показанное число", () => {
  it("летом в Киеве 21,1 становится 22, зимой −0,2 становится −1", () => {
    const kyiv = { timezone: "Europe/Kyiv", latitude: 50.45 };
    expect(shownTemperature(21.1, { ...kyiv, dateKey: "2026-07-15" })).toBe(22);
    expect(shownTemperature(-0.2, { ...kyiv, dateKey: "2026-01-15" })).toBe(-1);
  });

  it("никогда не показывает минус ноль", () => {
    expect(Object.is(roundTemperature(-0.4, "up"), 0)).toBe(true);
  });

  it("дата берётся в городе, а не по UTC", () => {
    const lateEvening = new Date(Date.UTC(2026, 3, 14, 22, 30));
    expect(dateKeyAt(lateEvening, 3 * 3600)).toBe("2026-04-15");
    expect(dateKeyAt(lateEvening, null)).toBe("2026-04-14");
  });
});
