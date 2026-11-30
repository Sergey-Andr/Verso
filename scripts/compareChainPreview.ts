import type { SideFacts } from "@/app/(components)/Compare/utils/compareModel";
import { collectEvents } from "@/app/(components)/Compare/utils/dayEvents";
import type { DayCurve } from "@/app/(components)/Compare/utils/dayEvents";
import { classifySide } from "@/app/(components)/Compare/utils/sideMode";
import { buildChain } from "@/app/(components)/Compare/utils/chainBuilder";
import type { ChainSide } from "@/app/(components)/Compare/utils/chainBuilder";
import { seasonOf } from "@/utils/season";

const JULY = new Date(Date.UTC(2026, 6, 15));

const flat = (value: number, length = 24): (number | null)[] =>
  Array.from({ length }, () => value);

const side = (
  name: string,
  facts: SideFacts,
  curve?: Partial<DayCurve>,
  hour = 12,
): ChainSide => {
  const season = seasonOf(facts.latitude ?? 0, JULY);

  return {
    name,
    facts,
    events: collectEvents({
      facts,
      season,
      mode: classifySide(facts, season),
      hour,
      curve: curve
        ? {
            weatherCode: flat(facts.weatherCode),
            temperature: flat(facts.temperature),
            apparent: flat(facts.apparentTemperature ?? facts.temperature),
            wind: flat(facts.windNow ?? facts.windSpeed),
            uv: flat(facts.uvIndexMax ?? 1),
            ...curve,
          }
        : null,
    }),
  };
};

const kherson = side(
  "Херсон",
  {
    weatherCode: 0,
    temperature: 30,
    apparentTemperature: 36,
    windSpeed: 14,
    windNow: 3,
    humidity: 75,
    uvIndexMax: 9,
    tempMin: 24,
    tempMax: 33,
    precipitation: 0,
    isNight: false,
    latitude: 46.6,
    utcOffset: 10800,
  },
  {
    wind: flat(3).map((value, at) => (at >= 20 ? 25 : value)),
    apparent: flat(36).map((value, at) => (at >= 21 ? 27 : value)),
    uv: flat(4).map((value, at) => (at >= 12 && at <= 16 ? 9 : value)),
  },
);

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
  precipitation: 10,
  isNight: false,
  latitude: 55.7,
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
  precipitation: 0,
  isNight: false,
  latitude: 46.4,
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
  precipitation: 40,
  isNight: false,
  latitude: 49.8,
});

const rainyKyiv = side(
  "Київ",
  {
    weatherCode: 61,
    temperature: 16,
    apparentTemperature: 14,
    windSpeed: 20,
    windNow: 14,
    humidity: 88,
    uvIndexMax: 2,
    tempMin: 12,
    tempMax: 18,
    precipitation: 80,
    isNight: false,
    latitude: 50.45,
  },
  {
    weatherCode: flat(61).map((value, at) =>
      at >= 12 && at <= 14 ? 3 : value,
    ),
  },
  9,
);

const almaty = side("Алмати", {
  weatherCode: 0,
  temperature: 31,
  apparentTemperature: 35,
  windSpeed: 12,
  windNow: 5,
  humidity: 40,
  uvIndexMax: 9,
  tempMin: 22,
  tempMax: 34,
  precipitation: 0,
  isNight: false,
  latitude: 43.2,
  utcOffset: 21600,
});

const pairs: [ChainSide, ChainSide][] = [
  [kherson, klaipeda],
  [klaipeda, kherson],
  [kherson, lviv],
  [odesa, lviv],
  [rainyKyiv, odesa],
  [kherson, almaty],
];

for (const [left, right] of pairs) {
  console.log(`\n=== ${left.name} ↔ ${right.name} ===`);
  console.log(
    `события слева: ${left.events.map((e) => e.id).join(", ") || "—"}`,
  );
  console.log(
    `события справа: ${right.events.map((e) => e.id).join(", ") || "—"}`,
  );

  for (let seed = 0; seed < 4; seed++) {
    const text = buildChain({ left, right, language: "ru", seed, at: JULY });
    console.log(
      text === null
        ? `  [${seed}] — цепочка не собралась`
        : `  [${seed}] (${text.length}) ${text}`,
    );
  }
}
