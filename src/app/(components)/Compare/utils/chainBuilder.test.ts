import { describe, expect, it } from "vitest";
import type { SideFacts } from "@/app/(components)/Compare/utils/compareModel";
import { collectEvents } from "@/app/(components)/Compare/utils/dayEvents";
import {
  classifySide,
  seasonOf,
} from "@/app/(components)/Compare/utils/sideMode";
import {
  buildChain,
  CHAIN_BUDGET,
  OUTDOOR_RANK,
} from "@/app/(components)/Compare/utils/chainBuilder";
import type { ChainSide } from "@/app/(components)/Compare/utils/chainBuilder";
import type { SideMode } from "@/app/(components)/Compare/utils/sideMode";
import { LINKS } from "@/app/(components)/Compare/utils/chainLinks";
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

  it("звено с часом требует событие, у которого час бывает", () => {
    for (const link of LINKS) {
      if (!link.text.ru.includes("{h}")) continue;
      expect(
        (link.needsLoser?.length ?? 0) + (link.needsWinner?.length ?? 0),
        link.id,
      ).toBeGreaterThan(0);
    }
  });
});

describe("сборка цепочки", () => {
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
