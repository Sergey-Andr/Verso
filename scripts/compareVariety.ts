import type { SideFacts } from "@/app/(components)/Compare/utils/compareModel";
import { collectEvents } from "@/app/(components)/Compare/utils/dayEvents";
import type { DayCurve } from "@/app/(components)/Compare/utils/dayEvents";
import {
  classifySide,
  seasonOf,
} from "@/app/(components)/Compare/utils/sideMode";
import {
  buildChain,
  roleOptions,
} from "@/app/(components)/Compare/utils/chainBuilder";
import type { ChainSide } from "@/app/(components)/Compare/utils/chainBuilder";

const SEEDS = 2000;

const OCTOBER = new Date(Date.UTC(2026, 9, 20, 12));
const JANUARY = new Date(Date.UTC(2026, 0, 20, 12));
const JULY = new Date(Date.UTC(2026, 6, 20, 12));

const flat = (value: number, length = 24): (number | null)[] =>
  Array.from({ length }, () => value);

const side = (
  name: string,
  at: Date,
  facts: SideFacts,
  extra: Partial<ChainSide> = {},
  curve: Partial<DayCurve> = {},
  hour = 12,
): ChainSide => {
  const season = seasonOf(facts.latitude ?? 0, at);

  return {
    name,
    facts,
    events: collectEvents({
      facts,
      season,
      mode: classifySide(facts, season),
      hour,
      curve: {
        weatherCode: flat(facts.weatherCode),
        temperature: flat(facts.temperature),
        apparent: flat(facts.apparentTemperature ?? facts.temperature),
        wind: flat(facts.windNow ?? facts.windSpeed),
        uv: flat(facts.uvIndexMax ?? 1),
        ...curve,
      },
      tomorrow: extra.tomorrow,
      sunsetHour: name === "Київ" ? 17.4 : undefined,
      daylightHours: at === OCTOBER ? 10.2 : undefined,
    }),
    ...extra,
  };
};

const common = {
  windSpeed: 12,
  windNow: 6,
  humidity: 70,
  uvIndexMax: 3,
  isNight: false,
};

const states: [string, Date, ChainSide, ChainSide][] = [
  [
    "осень: морось против ясной прохлады",
    OCTOBER,
    side("Львів", OCTOBER, {
      ...common,
      weatherCode: 53,
      temperature: 8,
      apparentTemperature: 5,
      tempMin: 5,
      tempMax: 10,
      latitude: 49.8,
      utcOffset: 10800,
    }, {
      tomorrow: { weatherCode: 3, tempMin: 4, tempMax: 9, rainChance: 40 },
    }),
    side("Херсон", OCTOBER, {
      ...common,
      weatherCode: 0,
      temperature: 13,
      apparentTemperature: 12,
      tempMin: 7,
      tempMax: 14,
      latitude: 46.6,
      utcOffset: 10800,
    }, {
      tomorrow: { weatherCode: 0, tempMin: 6, tempMax: 15, rainChance: 0 },
    }),
  ],
  [
    "осень: туман против серого дня",
    OCTOBER,
    side("Київ", OCTOBER, {
      ...common,
      weatherCode: 45,
      temperature: 7,
      apparentTemperature: 5,
      tempMin: 4,
      tempMax: 9,
      latitude: 50.4,
      utcOffset: 10800,
    }, {
      tomorrow: { weatherCode: 61, tempMin: 5, tempMax: 10, rainChance: 60 },
    }),
    side("Одеса", OCTOBER, {
      ...common,
      weatherCode: 3,
      temperature: 12,
      apparentTemperature: 11,
      tempMin: 8,
      tempMax: 13,
      latitude: 46.4,
      utcOffset: 10800,
    }, {
      tomorrow: { weatherCode: 3, tempMin: 7, tempMax: 12, rainChance: 20 },
    }),
  ],
  [
    "осень: дождь против тепла",
    OCTOBER,
    side("Київ", OCTOBER, {
      ...common,
      weatherCode: 61,
      temperature: 9,
      apparentTemperature: 6,
      tempMin: 6,
      tempMax: 11,
      latitude: 50.4,
      utcOffset: 10800,
    }, {
      tomorrow: { weatherCode: 3, tempMin: 3, tempMax: 6, rainChance: 20 },
    }),
    side("Одеса", OCTOBER, {
      ...common,
      weatherCode: 0,
      temperature: 19,
      apparentTemperature: 18,
      tempMin: 12,
      tempMax: 20,
      latitude: 46.4,
      utcOffset: 10800,
    }, {
      tomorrow: { weatherCode: 61, tempMin: 11, tempMax: 18, rainChance: 70 },
    }),
  ],
  [
    "зима: мороз против снега",
    JANUARY,
    side("Київ", JANUARY, {
      ...common,
      weatherCode: 0,
      temperature: -9,
      apparentTemperature: -13,
      tempMin: -14,
      tempMax: -7,
      latitude: 50.4,
      utcOffset: 7200,
    }),
    side("Львів", JANUARY, {
      ...common,
      weatherCode: 73,
      temperature: -3,
      apparentTemperature: -6,
      tempMin: -6,
      tempMax: -2,
      latitude: 49.8,
      utcOffset: 7200,
    }),
  ],
  [
    "лето: пекло против свежести",
    JULY,
    side("Херсон", JULY, {
      ...common,
      weatherCode: 0,
      temperature: 33,
      apparentTemperature: 37,
      uvIndexMax: 9,
      tempMin: 24,
      tempMax: 35,
      latitude: 46.6,
      utcOffset: 10800,
    }),
    side("Клайпеда", JULY, {
      ...common,
      weatherCode: 1,
      temperature: 19,
      apparentTemperature: 18,
      windNow: 20,
      tempMin: 14,
      tempMax: 21,
      latitude: 55.7,
      utcOffset: 10800,
    }),
  ],
  [
    "ночь против дня",
    JULY,
    side(
      "Херсон",
      JULY,
      {
        ...common,
        weatherCode: 0,
        temperature: 24,
        apparentTemperature: 24,
        tempMin: 18,
        tempMax: 28,
        isNight: true,
        latitude: 46.6,
        utcOffset: 10800,
      },
      {
        tomorrow: { weatherCode: 0, tempMin: 17, tempMax: 31, rainChance: 0 },
        sunriseHour: 5.4,
      },
      {},
      23,
    ),
    side("Ванкувер", JULY, {
      ...common,
      weatherCode: 3,
      temperature: 18,
      apparentTemperature: 17,
      tempMin: 13,
      tempMax: 20,
      latitude: 49.2,
      utcOffset: -25200,
    }),
  ],
];

for (const [label, at, left, right] of states) {
  const options = roleOptions({ left, right, language: "ru", seed: 0, at });
  const texts = new Set<string>();

  for (let seed = 0; seed < SEEDS; seed++) {
    const text = buildChain({ left, right, language: "ru", seed, at });
    if (text) texts.add(text);
  }

  const filled = Object.entries(options).filter(([, count]) => count > 0);
  const ceiling = filled.reduce((total, [, count]) => total * count, 1);

  console.log(`\n=== ${label} ===`);
  console.log(
    `варианты по ролям: ${filled
      .map(([role, count]) => `${role} ${count}`)
      .join(", ")}`,
  );
  const narrow = [...filled].sort((a, b) => a[1] - b[1]).slice(0, 3);

  console.log(`сочетаний звеньев: ${ceiling}`);
  console.log(
    `самые узкие роли: ${narrow.map(([role, count]) => `${role} ${count}`).join(", ")}`,
  );
  console.log(
    `разных строк на ${SEEDS} зёрен: ${texts.size} (сверх сочетаний их множат связки)`,
  );
}
