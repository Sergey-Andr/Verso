import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  getDetailedIconName,
  getWeatherIcon,
  getWeatherIconName,
  weatherIconCorrection,
} from "@/utils/getWeatherIcon";

const WMO_CODES = [
  0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77,
  80, 81, 82, 85, 86, 95, 96, 99,
];

const iconPath = (name: string) =>
  path.resolve(import.meta.dirname, "..", "..", "public", "weather", `${name}.png`);

describe("weatherIconCorrection", () => {
  it("сводит морось и туман к своим базовым кодам без солнца", () => {
    expect(weatherIconCorrection(48)).toEqual({ code: 45, sun: false });
    expect(weatherIconCorrection(51)).toEqual({ code: 61, sun: false });
    expect(weatherIconCorrection(53)).toEqual({ code: 63, sun: false });
    expect(weatherIconCorrection(55)).toEqual({ code: 65, sun: false });
    expect(weatherIconCorrection(56)).toEqual({ code: 66, sun: false });
    expect(weatherIconCorrection(57)).toEqual({ code: 67, sun: false });
  });

  it("ливни и малую облачность помечает наложением солнца", () => {
    expect(weatherIconCorrection(1)).toEqual({ code: 2, sun: true });
    expect(weatherIconCorrection(80)).toEqual({ code: 65, sun: true });
    expect(weatherIconCorrection(81)).toEqual({ code: 65, sun: true });
    expect(weatherIconCorrection(82)).toEqual({ code: 65, sun: true });
    expect(weatherIconCorrection(85)).toEqual({ code: 75, sun: true });
    expect(weatherIconCorrection(86)).toEqual({ code: 75, sun: true });
  });

  it("код, которого нет в таблице, оставляет как есть", () => {
    expect(weatherIconCorrection(0)).toEqual({ code: 0, sun: false });
    expect(weatherIconCorrection(95)).toEqual({ code: 95, sun: false });
    expect(weatherIconCorrection(99)).toEqual({ code: 99, sun: false });
  });
});

describe("getDetailedIconName", () => {
  it("ночной вариант есть только у ясного неба", () => {
    expect(getDetailedIconName(0, true).code).toBe("0.night");
    expect(getDetailedIconName(0, false).code).toBe("0");
    expect(getDetailedIconName(3, true).code).toBe("3");
    expect(getDetailedIconName(61, true).code).toBe("61");
  });

  it("наложение солнца не зависит от ночи", () => {
    expect(getDetailedIconName(1, true)).toEqual({ code: "2", sun: true });
  });

  it("каждому коду WMO соответствует существующий файл картинки", () => {
    for (const code of WMO_CODES) {
      const { code: name } = getDetailedIconName(code);
      expect(existsSync(iconPath(name)), `нет картинки для WMO ${code} → ${name}`).toBe(true);
    }
    for (const overlay of ["0", "0.night"]) {
      expect(existsSync(iconPath(overlay)), `нет наложения ${overlay}`).toBe(true);
    }
  });
});

describe("getWeatherIcon", () => {
  it("оставляет только ясно, пасмурно и общую иконку", () => {
    expect(getWeatherIcon(0)).toBe(0);
    expect(getWeatherIcon(3)).toBe(3);
    expect(getWeatherIcon(1)).toBe(2);
    expect(getWeatherIcon(61)).toBe(2);
    expect(getWeatherIcon(95)).toBe(2);
  });

  it("упрощённый набор тоже не выходит за существующие файлы", () => {
    for (const code of WMO_CODES) {
      expect(existsSync(iconPath(getWeatherIconName(code))), `WMO ${code}`).toBe(true);
      expect(existsSync(iconPath(getWeatherIconName(code, true))), `WMO ${code} ночью`).toBe(true);
    }
  });

  it("ночной вариант в упрощённом наборе есть только у ясного неба", () => {
    expect(getWeatherIconName(0, true)).toBe("0.night");
    expect(getWeatherIconName(3, true)).toBe("3");
    expect(getWeatherIconName(61, true)).toBe("2");
  });
});
