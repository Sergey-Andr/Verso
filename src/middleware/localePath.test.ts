import { describe, expect, it } from "vitest";
import {
  internalPathFor,
  isPolicyPath,
  languageFromAcceptHeader,
  coordinateCityPath,
  localizedCityPath,
  movedPathFor,
  policyPath,
  splitLocalePath,
  swapLanguageInPath,
} from "@/middleware/localePath";

describe("splitLocalePath", () => {
  it("отделяет язык от остального пути", () => {
    expect(splitLocalePath("/uk/погода/Київ/50.45/30.52")).toEqual({
      lang: "uk",
      rest: "/погода/Київ/50.45/30.52",
    });
    expect(splitLocalePath("/en")).toEqual({ lang: "en", rest: "/" });
  });

  it("путь без языка языком не считает", () => {
    expect(splitLocalePath("/погода/Київ/50.45/30.52")).toBeNull();
    expect(splitLocalePath("/")).toBeNull();
    expect(splitLocalePath("/de/погода/Berlin/52.5/13.4")).toBeNull();
  });
});

describe("internalPathFor", () => {
  it("страница города сводится к одному внутреннему маршруту на всех языках", () => {
    expect(internalPathFor({ lang: "uk", rest: "/погода/Київ/703448" })).toBe(
      "/weather/Київ/703448",
    );
    expect(internalPathFor({ lang: "ru", rest: "/погода/Киев/703448" })).toBe(
      "/weather/Киев/703448",
    );
    expect(internalPathFor({ lang: "en", rest: "/weather/Kyiv/703448" })).toBe(
      "/weather/Kyiv/703448",
    );
  });

  it("старый адрес с координатами и адрес из одного названия тоже доходят до страниц", () => {
    expect(
      internalPathFor({ lang: "uk", rest: "/погода/Київ/50.45/30.52" }),
    ).toBe("/weather/Київ/50.45/30.52");
    expect(internalPathFor({ lang: "uk", rest: "/погода/Київ" })).toBe(
      "/weather/Київ",
    );
  });

  it("пустой или слишком длинный адрес города внутренним маршрутом не становится", () => {
    expect(internalPathFor({ lang: "uk", rest: "/погода" })).toBeNull();
    expect(
      internalPathFor({ lang: "uk", rest: "/погода/Київ/50.45/30.52/x" }),
    ).toBeNull();
  });

  it("главная и прочие страницы проходят как есть", () => {
    expect(internalPathFor({ lang: "uk", rest: "/" })).toBe("/");
    expect(internalPathFor({ lang: "ru", rest: "/policy" })).toBe("/policy");
  });
});

describe("movedPathFor", () => {
  it("старый адрес политики ведёт на новый", () => {
    expect(movedPathFor("/privacy")).toBe("/policy");
    expect(movedPathFor("/privacy/")).toBe("/policy/");
  });

  it("прочие адреса переносом не считаются", () => {
    expect(movedPathFor("/policy")).toBeNull();
    expect(movedPathFor("/")).toBeNull();
    expect(movedPathFor("/privacy-old")).toBeNull();
    expect(movedPathFor("/погода/Київ/50.45/30.52")).toBeNull();
  });
});

describe("policyPath", () => {
  it("адрес политики всегда с языком", () => {
    expect(policyPath("ru")).toBe("/ru/policy");
    expect(policyPath()).toBe("/uk/policy");
  });

  it("политику узнаёт на любом языке и только её", () => {
    expect(isPolicyPath("/en/policy")).toBe(true);
    expect(isPolicyPath("/uk/policy/")).toBe(true);
    expect(isPolicyPath("/policy")).toBe(false);
    expect(isPolicyPath("/uk")).toBe(false);
    expect(isPolicyPath(null)).toBe(false);
  });
});

describe("localizedCityPath", () => {
  it("адрес — название и номер места, сегмент пути зависит от языка", () => {
    expect(localizedCityPath("Київ", 703448, "uk")).toBe(
      `/uk/${encodeURIComponent("погода")}/${encodeURIComponent("Київ")}/703448`,
    );
    expect(localizedCityPath("Kyiv", 703448, "en")).toBe("/en/weather/Kyiv/703448");
  });
});

describe("coordinateCityPath", () => {
  it("запасной адрес огрубляет координаты до двух знаков", () => {
    expect(coordinateCityPath("Kyiv", 50.4501234, 30.5234567, "en")).toBe(
      "/en/weather/Kyiv/50.45/30.52",
    );
  });
});

describe("swapLanguageInPath", () => {
  it("меняет язык и сегмент, оставляя название и координаты", () => {
    expect(swapLanguageInPath("/uk/погода/Київ/50.45/30.52", "en")).toBe(
      "/en/weather/Київ/50.45/30.52",
    );
    expect(swapLanguageInPath("/en/weather/Kyiv/50.45/30.52", "ru")).toBe(
      "/ru/погода/Kyiv/50.45/30.52",
    );
  });

  it("на главной и прочих страницах меняется только префикс", () => {
    expect(swapLanguageInPath("/uk", "ru")).toBe("/ru");
    expect(swapLanguageInPath("/uk/policy", "en")).toBe("/en/policy");
    expect(swapLanguageInPath("/", "ru")).toBe("/ru");
  });
});

describe("languageFromAcceptHeader", () => {
  it("берёт самый желанный из поддерживаемых", () => {
    expect(languageFromAcceptHeader("ru-RU,ru;q=0.9,en;q=0.8")).toBe("ru");
    expect(languageFromAcceptHeader("en-US,en;q=0.9")).toBe("en");
    expect(languageFromAcceptHeader("uk-UA,uk;q=0.9,ru;q=0.5")).toBe("uk");
  });

  it("незнакомые языки и пустая строка дают язык по умолчанию", () => {
    expect(languageFromAcceptHeader("de-DE,de;q=0.9")).toBe("uk");
    expect(languageFromAcceptHeader(null)).toBe("uk");
    expect(languageFromAcceptHeader("")).toBe("uk");
  });

  it("порядок берётся из веса, а не из позиции", () => {
    expect(languageFromAcceptHeader("de;q=1.0,en;q=0.4,ru;q=0.8")).toBe("ru");
  });
});
