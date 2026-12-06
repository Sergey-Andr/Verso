import { describe, expect, it } from "vitest";
import type { SideFacts } from "@/app/(components)/Compare/utils/compareModel";
import {
  collectEvents,
  EVENT_TOPIC,
} from "@/app/(components)/Compare/utils/dayEvents";
import {
  classifySide,
  seasonOf,
} from "@/app/(components)/Compare/utils/sideMode";
import {
  buildChain,
  CHAIN_BUDGET,
  OUTDOOR_RANK,
  SKELETON_ROLES,
  subjectsOf,
} from "@/app/(components)/Compare/utils/chainBuilder";
import type { ChainSide } from "@/app/(components)/Compare/utils/chainBuilder";
import type { SideMode } from "@/app/(components)/Compare/utils/sideMode";
import {
  CONNECTIVE_START,
  FLIPPED_ORDER,
  LINKS,
  NIGHT_ORDER,
  NIGHT_PRIORITY,
  ROLE_ORDER,
  ROLE_SETS,
  SAME_ORDER,
  SAME_PRIORITY,
} from "@/app/(components)/Compare/utils/chainLinks";
import type { LinkRole } from "@/app/(components)/Compare/utils/chainLinks";

const JULY = new Date(Date.UTC(2026, 6, 15));

const KNOWN_SLOTS = new Set([
  "a",
  "b",
  "ta",
  "tb",
  "tw",
  "tc",
  "fa",
  "fb",
  "d",
  "loa",
  "h",
  "h2",
  "la",
  "lb",
  "tna",
  "txa",
  "sa",
]);

const JANUARY = new Date(Date.UTC(2026, 0, 15));

const OCTOBER = new Date(Date.UTC(2026, 9, 15));

const side = (name: string, facts: SideFacts, at = JULY): ChainSide => {
  const season = seasonOf(facts.latitude ?? 0, at);

  return {
    name,
    facts,
    events: collectEvents({
      facts,
      season,
      mode: classifySide(facts, season),
      hour: 12,
    }),
  };
};

const kherson = side("Херсон", {
  weatherCode: 0,
  temperature: 30,
  apparentTemperature: 36,
  windSpeed: 14,
  windNow: 3,
  humidity: 75,
  uvIndexMax: 9,
  tempMin: 24,
  tempMax: 33,
  isNight: false,
  latitude: 46.6,
});

const klaipeda = side("Клайпеда", {
  weatherCode: 1,
  temperature: 20,
  apparentTemperature: 19,
  windSpeed: 24,
  windNow: 20,
  humidity: 68,
  uvIndexMax: 4,
  tempMin: 14,
  tempMax: 21,
  isNight: false,
  latitude: 55.7,
});

const lviv = side("Львів", {
  weatherCode: 3,
  temperature: 17,
  apparentTemperature: 15,
  windSpeed: 18,
  windNow: 12,
  humidity: 72,
  uvIndexMax: 3,
  tempMin: 11,
  tempMax: 19,
  isNight: false,
  latitude: 49.8,
});

const odesa = side("Одеса", {
  weatherCode: 0,
  temperature: 27,
  apparentTemperature: 28,
  windSpeed: 12,
  windNow: 8,
  humidity: 55,
  uvIndexMax: 7,
  tempMin: 19,
  tempMax: 28,
  isNight: false,
  latitude: 46.4,
});

const chain = (left: ChainSide, right: ChainSide, seed = 0): string | null =>
  buildChain({ left, right, language: "ru", seed, at: JULY });

describe("словарь звеньев", () => {
  it("у каждого звена одни и те же подстановки на всех языках", () => {
    for (const link of LINKS) {
      const slots = (text: string) =>
        [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

      expect(slots(link.text.uk), link.id).toEqual(slots(link.text.ru));
      expect(slots(link.text.en), link.id).toEqual(slots(link.text.ru));
      for (const slot of slots(link.text.ru)) {
        expect(KNOWN_SLOTS.has(slot), `${link.id}: {${slot}}`).toBe(true);
      }
    }
  });

  it("название города не ставится после предлога, требующего падежа", () => {
    const trap =
      /\b(у|в|к|с|о|об|на|от|до|про|за|под|над|из|при|для|без|по|з|від|під|із)\s\{[ab]\}/i;

    for (const link of LINKS) {
      expect(trap.test(link.text.ru), `${link.id} ru: ${link.text.ru}`).toBe(
        false,
      );
      expect(trap.test(link.text.uk), `${link.id} uk: ${link.text.uk}`).toBe(
        false,
      );
    }
  });

  it("после названия города не стоит слово, согласуемое по роду", () => {
    const adjective = /\{[ab]\}\s+[^\s,.:;!?—]*(ый|ий|ій|ой|ая|яя|ое)(?=[\s,.:;!?—]|$)/i;
    const past =
      /\{[ab]\}\s+[^\s,.:;!?—]{2,}(ла|ло|лся|лась|лася|лося|вся|[аеиоуяі][лв])(?=[\s,.:;!?—]|$)/i;

    for (const link of LINKS) {
      for (const language of ["ru", "uk"] as const) {
        const text = link.text[language];
        const label = `${link.id} ${language}: ${text}`;

        expect(adjective.test(text), label).toBe(false);
        expect(past.test(text), label).toBe(false);
      }
    }
  });

  it("у каждой пары режимов, кроме грозы и ночи, есть звено разрыва без порога", () => {
    const ranked = Object.entries(OUTDOOR_RANK).filter(
      ([mode]) => mode !== "storm" && mode !== "night",
    ) as [SideMode, number][];

    for (const [loserMode, loserRank] of ranked) {
      for (const [winnerMode, winnerRank] of ranked) {
        if (winnerRank <= loserRank) continue;

        const covering = LINKS.filter(
          (link) =>
            link.role === "gap" &&
            link.minGap === undefined &&
            link.seasons === undefined &&
            link.loserWarmer === undefined &&
            link.needsLoser === undefined &&
            link.needsWinner === undefined &&
            link.needsPair === undefined &&
            (link.loserModes?.includes(loserMode) ?? true) &&
            (link.winnerModes?.includes(winnerMode) ?? true),
        );

        expect(covering.length, `${loserMode} → ${winnerMode}`).toBeGreaterThan(
          0,
        );
      }
    }
  });

  it("состав шире порядка слов, и лишние роли в текст не попадают", () => {
    const chosen = new Set(ROLE_SETS.flat());
    const flipped = new Set(FLIPPED_ORDER);
    const outside = [...chosen].filter((role) => !flipped.has(role));

    expect(outside.sort()).toEqual(["burden", "culprit"]);

    const flippedText = [0, 1, 2, 3, 4, 5, 6, 7, 8]
      .map((seed) => chain(kherson, klaipeda, seed) as string)
      .filter((text) => text.includes("тем временем при"));

    for (const text of flippedText) {
      for (const link of LINKS) {
        if (!outside.includes(link.role)) continue;
        if (link.text.ru.includes("{")) continue;
        expect(
          text.toLowerCase().includes(link.text.ru.toLowerCase()),
          `${link.id}: ${text}`,
        ).toBe(false);
      }
    }
  });

  it("предмет звена выводится из условий, а не объявляется вторым списком", () => {
    for (const link of LINKS) {
      const said = subjectsOf(link);

      expect(said, link.id).toContain(link.topic);
      expect(new Set(said).size, link.id).toBe(said.length);

      if (SKELETON_ROLES.has(link.role)) {
        expect(said, link.id).toEqual([link.topic]);
        continue;
      }

      for (const id of [
        ...(link.needsLoser ?? []),
        ...(link.needsWinner ?? []),
      ]) {
        expect(said, `${link.id} ← ${id}`).toContain(EVENT_TOPIC[id]);
      }
    }
  });

  it("звено, требующее двух признаков сразу, заведено выводком, а не в одиночку", () => {
    const broods = new Map<string, number>();

    for (const link of LINKS) {
      const required = [
        ...(link.needsLoser ?? []),
        ...(link.needsWinner ?? []),
      ];
      if (required.length < 2) continue;
      const key = `${link.role} ${[...required].sort().join("+")}`;
      broods.set(key, (broods.get(key) ?? 0) + 1);
    }

    for (const [key, count] of broods) {
      expect(count, key).toBeGreaterThan(1);
    }
  });

  it("звено с часом требует событие, у которого час бывает", () => {
    for (const link of LINKS) {
      if (!link.text.ru.includes("{h}")) continue;
      expect(
        (link.needsLoser?.length ?? 0) + (link.needsWinner?.length ?? 0),
        link.id,
      ).toBeGreaterThan(0);
    }
  });

  it("оборот присоединяется без знака, поэтому не начинается ни с союза, ни с точки", () => {
    for (const link of LINKS) {
      if (link.form !== "phrase") continue;
      for (const language of ["ru", "uk", "en"] as const) {
        const text = link.text[language].trimStart();
        expect(
          CONNECTIVE_START[language].test(text),
          `${link.id} ${language}`,
        ).toBe(false);
        expect(/[.!?]$/.test(text), `${link.id} ${language}`).toBe(false);
        expect(/^\{|^[a-zа-яіїєґ]/u.test(text), `${link.id} ${language}`).toBe(
          true,
        );
      }
    }
  });

  it("в каждом составе есть совет обеим сторонам", () => {
    for (const [index, set] of ROLE_SETS.entries()) {
      expect(set.includes("adviceLoser"), `состав ${index}`).toBe(true);
      expect(set.includes("adviceWinner"), `состав ${index}`).toBe(true);
    }
  });

  it("хвост начинается с союза, иначе он приклеится без знака и слипнется", () => {
    for (const link of LINKS) {
      if (link.form !== "tail") continue;
      for (const language of ["ru", "uk", "en"] as const) {
        expect(
          CONNECTIVE_START[language].test(link.text[language].trimStart()),
          `${link.id} ${language}`,
        ).toBe(true);
      }
    }
  });
});

describe("сборка цепочки", () => {
  it("после звена о сочетании текст не говорит про ветер второй раз", () => {
    const windyDrizzle = side(
      "Одеса",
      {
        weatherCode: 53,
        temperature: 9,
        apparentTemperature: 4,
        windSpeed: 10,
        windNow: 32,
        humidity: 85,
        uvIndexMax: 1,
        tempMin: 7,
        tempMax: 11,
        precipitation: 60,
        isNight: false,
        latitude: 46.4,
      },
      OCTOBER,
    );
    const clearWarm = side(
      "Херсон",
      {
        weatherCode: 0,
        temperature: 18,
        apparentTemperature: 18,
        windSpeed: 10,
        windNow: 5,
        humidity: 60,
        uvIndexMax: 2,
        tempMin: 12,
        tempMax: 19,
        precipitation: 0,
        isNight: false,
        latitude: 46.6,
      },
      OCTOBER,
    );

    const combined = LINKS.filter((link) => {
      const said = subjectsOf(link);
      return said.includes("rain") && said.includes("wind");
    });
    const windOnly = LINKS.filter((link) => {
      const said = subjectsOf(link);
      return said.includes("wind") && !said.includes("rain");
    });

    let seen = 0;

    for (let seed = 0; seed < 200; seed++) {
      const text = buildChain({
        left: windyDrizzle,
        right: clearWarm,
        language: "ru",
        seed,
        at: OCTOBER,
      });
      if (!text) continue;

      const said = combined.filter((link) =>
        text.includes(link.text.ru.slice(0, 20)),
      );
      if (!said.length) continue;
      seen += 1;

      for (const wind of windOnly) {
        expect(text.includes(wind.text.ru.slice(0, 18)), `${seed} ${wind.id}`).toBe(
          false,
        );
      }
    }

    expect(seen).toBeGreaterThan(0);
  });

  it("укладывается в бюджет и не оставляет незакрытых подстановок", () => {
    for (const seed of [0, 1, 2, 3, 4, 5]) {
      for (const pair of [
        [kherson, klaipeda],
        [klaipeda, kherson],
        [kherson, lviv],
        [odesa, lviv],
      ] as [ChainSide, ChainSide][]) {
        const text = chain(pair[0], pair[1], seed);
        expect(text).not.toBeNull();
        expect((text as string).length).toBeLessThanOrEqual(CHAIN_BUDGET);
        expect(text).not.toContain("{");
        expect(text).not.toContain("  ");
      }
    }
  });

  it("называет прохладнее того, кто действительно прохладнее", () => {
    const texts = [0, 1, 2, 3, 4, 5, 6, 7].map(
      (seed) => chain(odesa, lviv, seed) as string,
    );

    for (const text of texts) {
      expect(text, text).not.toContain("Львів сегодня теплее");
      expect(text, text).not.toContain("Одеса сегодня прохладнее");
    }

    expect(
      texts.some((text) => text.includes("Львів сегодня прохладнее")),
      texts.join("\n"),
    ).toBe(true);
  });

  it("совет проигравшему и совет выигравшему уживаются в одном тексте", () => {
    const text = (chain(kherson, klaipeda, 0) as string).toLowerCase();

    const carries = (role: LinkRole): boolean =>
      LINKS.some(
        (link) =>
          link.role === role &&
          !link.text.ru.includes("{") &&
          text.includes(link.text.ru.toLowerCase()),
      );

    expect(carries("adviceLoser"), text).toBe(true);
    expect(carries("adviceWinner"), text).toBe(true);
  });

  it("на одинаковой погоде переходит на общий каркас", () => {
    const text = chain(kherson, kherson) as string;

    expect(text).not.toBeNull();
    expect(text).toMatch(/почти не отличаются|одно и то же/);
  });

  it("собирает текст при разнице в два градуса и разных режимах", () => {
    const snowy = side(
      "Львів",
      {
        weatherCode: 73,
        temperature: -4,
        apparentTemperature: -7,
        windSpeed: 12,
        windNow: 6,
        humidity: 88,
        uvIndexMax: 0,
        tempMin: -7,
        tempMax: -3,
        isNight: false,
        latitude: 49.8,
      },
      JANUARY,
    );

    const frosty = side(
      "Київ",
      {
        weatherCode: 0,
        temperature: -6,
        apparentTemperature: -11,
        windSpeed: 14,
        windNow: 9,
        humidity: 76,
        uvIndexMax: 0,
        tempMin: -12,
        tempMax: -5,
        isNight: false,
        latitude: 50.4,
      },
      JANUARY,
    );

    const text = buildChain({
      left: snowy,
      right: frosty,
      language: "ru",
      seed: 0,
      at: JANUARY,
    });

    expect(text).not.toBeNull();
    expect(text as string).toContain("Львів");
    expect(text as string).toContain("Київ");
  });

  it("ночной стороне даёт рамку, а не место проигравшего", () => {
    const facts = {
      weatherCode: 0,
      temperature: 24,
      apparentTemperature: 24,
      windSpeed: 8,
      windNow: 4,
      humidity: 60,
      uvIndexMax: 0,
      tempMin: 18,
      tempMax: 27,
      isNight: true,
      latitude: 46.6,
      utcOffset: 10800,
    };

    const sleeping: ChainSide = {
      ...side("Херсон", facts),
      tomorrow: { weatherCode: 0, tempMin: 17, tempMax: 29, rainChance: 0 },
      sunriseHour: 5.5,
    };

    const awake = side("Ванкувер", {
      weatherCode: 3,
      temperature: 14,
      apparentTemperature: 12,
      windSpeed: 12,
      windNow: 7,
      humidity: 70,
      uvIndexMax: 3,
      tempMin: 10,
      tempMax: 16,
      isNight: false,
      latitude: 49.2,
      utcOffset: -25200,
    });

    const text = chain(sleeping, awake, 0) as string;

    expect(text).not.toBeNull();
    expect(text).toMatch(/в ночи|показывает|в темноте|досыпает/);
    expect(text).not.toContain("в выигрыше");
  });

  it("ночь без прогноза на завтра и без рассвета всё равно собирается", () => {
    const sleeping = side("Херсон", {
      ...kherson.facts,
      isNight: true,
      utcOffset: 10800,
    });

    const text = chain(sleeping, klaipeda, 3) as string;

    expect(text).not.toBeNull();
    expect(text).not.toContain("{");
    expect(text).not.toMatch(/до \./);
  });

  it("обе стороны в ночи сравниваются общим каркасом", () => {
    const left = side("Херсон", { ...kherson.facts, isNight: true });
    const right = side("Одеса", { ...odesa.facts, isNight: true });

    expect(chain(left, right)).not.toBeNull();
  });

  it("молчит на грозе", () => {
    const stormy = side("Херсон", {
      ...kherson.facts,
      weatherCode: 95,
    });

    expect(chain(stormy, klaipeda)).toBeNull();
  });
});

describe("градусы в тексте сравнения", () => {
  const winterSide = (
    name: string,
    facts: SideFacts,
    tomorrow: ChainSide["tomorrow"] = null,
  ): ChainSide => ({ ...side(name, facts, JANUARY), tomorrow });

  const degreesIn = (text: string): number[] =>
    [...text.matchAll(/([+-]?\d+)°/g)].map((match) => Number(match[1]));

  it("совпадают с числами панели, округлёнными по сезону", () => {
    const left = winterSide(
      "Київ",
      {
        weatherCode: 0,
        temperature: 7.6,
        apparentTemperature: 3.8,
        windSpeed: 10,
        windNow: 6,
        humidity: 70,
        uvIndexMax: 1,
        tempMin: -2.4,
        tempMax: 8.2,
        isNight: false,
        latitude: 50.4,
      },
      { weatherCode: 0, tempMin: -5.3, tempMax: 10.7, rainChance: 0 },
    );
    const right = winterSide(
      "Лісабон",
      {
        weatherCode: 0,
        temperature: 12.9,
        apparentTemperature: 14.7,
        windSpeed: 10,
        windNow: 6,
        humidity: 70,
        uvIndexMax: 2,
        tempMin: 6.3,
        tempMax: 13.4,
        isNight: false,
        latitude: 38.7,
      },
      { weatherCode: 0, tempMin: 5.2, tempMax: 15.6, rainChance: 0 },
    );

    const nearestOnly = new Set([8, 4, -2, -5, 11, 13, 15]);
    const seen = new Set<number>();

    for (let seed = 0; seed < 300; seed += 1) {
      for (const language of ["uk", "ru", "en"] as const) {
        const text = buildChain({ left, right, language, seed, at: JANUARY });
        if (!text) continue;
        for (const value of degreesIn(text)) {
          seen.add(value);
          expect(nearestOnly.has(value), `${value}° в «${text}»`).toBe(false);
        }
      }
    }

    expect(seen.size).toBeGreaterThan(2);
  });
});
