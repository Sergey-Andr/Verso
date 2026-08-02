import { describe, expect, it } from "vitest";
import {
  windDirectionFullKey,
  windDirectionShortKey,
  windRhumb,
} from "@/utils/windDirection";
import uk from "@/locales/uk/translation.json";
import ru from "@/locales/ru/translation.json";
import en from "@/locales/en/translation.json";

const LOCALES = { uk, ru, en } as Record<string, Record<string, any>>;

const lookup = (dict: Record<string, any>, key: string): unknown =>
  key.split(".").reduce<any>((node, part) => node?.[part], dict);

describe("windRhumb", () => {
  it("делит круг на восемь секторов по границам в 22.5°", () => {
    expect(windRhumb(0)).toBe("north");
    expect(windRhumb(22)).toBe("north");
    expect(windRhumb(23)).toBe("north_east");
    expect(windRhumb(45)).toBe("north_east");
    expect(windRhumb(90)).toBe("east");
    expect(windRhumb(135)).toBe("south_east");
    expect(windRhumb(180)).toBe("south");
    expect(windRhumb(225)).toBe("south_west");
    expect(windRhumb(270)).toBe("west");
    expect(windRhumb(315)).toBe("north_west");
    expect(windRhumb(350)).toBe("north");
  });

  it("значение вне круга приводится к кругу, а не отбрасывается", () => {
    expect(windRhumb(360)).toBe("north");
    expect(windRhumb(450)).toBe("east");
    expect(windRhumb(-90)).toBe("west");
  });

  it("на нечисло отвечает севером, а не падает", () => {
    expect(windRhumb(NaN)).toBe("north");
    expect(windRhumb(Infinity)).toBe("north");
  });
});

describe("подписи направления", () => {
  const degrees = [0, 45, 90, 135, 180, 225, 270, 315];

  it("полное название есть во всех трёх языках", () => {
    for (const [lng, dict] of Object.entries(LOCALES)) {
      for (const deg of degrees) {
        const key = windDirectionFullKey(deg);
        expect(lookup(dict, key), `${lng}: нет ${key}`).toBeTruthy();
      }
    }
  });

  it("короткое название есть во всех трёх языках", () => {
    for (const [lng, dict] of Object.entries(LOCALES)) {
      for (const deg of degrees) {
        const key = windDirectionShortKey(deg);
        expect(lookup(dict, key), `${lng}: нет ${key}`).toBeTruthy();
      }
    }
  });

  it("полное название и сокращение — разные подписи", () => {
    expect(lookup(LOCALES.ru, windDirectionFullKey(90))).toBe("Восток");
    expect(lookup(LOCALES.ru, windDirectionShortKey(90))).toBe("В");
  });
});
