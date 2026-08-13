import { describe, expect, it } from "vitest";
import {
  clampCaption,
  clampCity,
  compareVerdict,
} from "@/app/(components)/Compare/utils/compareText";
import { SideFacts } from "@/app/(components)/Compare/utils/compareModel";
import ru from "@/locales/ru/translation.json";

const NAMES = { left: "Чернигов", right: "Киев" };

const side = (over: Partial<SideFacts> = {}): SideFacts => ({
  weatherCode: 0,
  temperature: 20,
  windSpeed: 2,
  isNight: false,
  ...over,
});

const dictionary = (key: string, vars: Record<string, string | number>) => {
  const raw = key
    .split(".")
    .reduce<any>((node, part) => (node == null ? node : node[part]), ru);
  if (typeof raw !== "string") return "";
  return raw.replace(/{{(\w+)}}/g, (_, name) => String(vars[name] ?? ""));
};

describe("compareVerdict", () => {
  it("отдаёт ключи, а не готовый текст, поэтому окно и картинка не могут разойтись", () => {
    const parts = compareVerdict(
      side({ temperature: 24 }),
      side({ temperature: 21 }),
      NAMES,
    );

    expect(parts[0]).toEqual({
      key: "compare.hero_warmer",
      vars: { degrees: 3, name: "Чернигов" },
    });
    expect(parts.map((part) => dictionary(part.key, part.vars)).join(" ")).toBe(
      "Теплее на 3° — Чернигов. И погулять там же.",
    );
  });

  it("гроза вытесняет всё остальное", () => {
    const parts = compareVerdict(side({ weatherCode: 95 }), side(), NAMES);

    expect(parts).toHaveLength(1);
    expect(parts[0].key).toBe("compare.hero_storm");
  });
});

describe("обрезка подписей", () => {
  it("режет по одной длине для обоих представлений", () => {
    expect(clampCaption("Дом родителей у самого моря")).toBe(
      "Дом родителей у самого м",
    );
    expect(clampCaption("Дом родителей у самого моря")).toHaveLength(24);
    expect(clampCity("  Каменец-Подольский  ")).toBe("Каменец-Подольский");
  });
});
