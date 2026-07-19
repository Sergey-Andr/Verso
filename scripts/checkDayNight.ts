import { CITIES } from "../src/constants/apiRequests.ts";
import {
  ANCHOR_RADIUS_MINUTES,
  resolveIsNight,
} from "../src/utils/dayNight.ts";
import { solarBounds } from "../src/utils/solar.ts";

const ZONE = "Europe/Kyiv";
const ANCHOR = { lat: 50.4501, lon: 30.5234 };

const dayKey = process.argv[2] ?? new Date().toISOString().slice(0, 10);
const [Y, M, D] = dayKey.split("-").map(Number);
const offsetSeconds =
  M >= 4 && M <= 9 ? 10800 : M === 3 || M === 10 ? 10800 : 7200;

const midnightUtcMs = Date.UTC(Y, M - 1, D) - offsetSeconds * 1000;
const hhmm = (min: number) => {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(
    Math.floor(m % 60),
  ).padStart(2, "0")}`;
};

console.log(
  `Дата ${dayKey}, смещение +${offsetSeconds / 3600}, порог ${ANCHOR_RADIUS_MINUTES} мин\n`,
);

const anchorBounds = solarBounds(ANCHOR.lat, ANCHOR.lon, dayKey, offsetSeconds);
console.log("Радиус относительно Киева и собственные восход/закат:");
let overThreshold = 0;
for (const c of CITIES) {
  const own = solarBounds(c.lat, c.lon, dayKey, offsetSeconds);
  if (own.kind !== "normal" || anchorBounds.kind !== "normal") {
    console.log(`  ${c.id.padEnd(14)} полярный режим: ${own.kind}`);
    continue;
  }
  const radius = Math.max(
    Math.abs(own.sunriseMin - anchorBounds.sunriseMin),
    Math.abs(own.sunsetMin - anchorBounds.sunsetMin),
  );
  const over = radius > ANCHOR_RADIUS_MINUTES;
  if (over) overThreshold++;
  console.log(
    `  ${c.id.padEnd(14)} восход ${hhmm(own.sunriseMin)} закат ${hhmm(
      own.sunsetMin,
    )}  радиус ${radius.toFixed(1).padStart(5)} мин  ${
      over ? "ВЫШЕ ПОРОГА, покажет свою правду" : "берёт опору"
    }`,
  );
}

console.log("\nЛента суток, д = день, н = ночь, шаг 1 час:");
console.log(
  `  ${"".padEnd(14)}${[...Array(24)].map((_, h) => String(h % 10)).join("")}`,
);
for (const c of CITIES) {
  const row = [...Array(24)]
    .map((_, h) =>
      resolveIsNight({
        lat: c.lat,
        lon: c.lon,
        timezone: ZONE,
        utcOffsetSeconds: offsetSeconds,
        nowMs: midnightUtcMs + (h * 60 + 30) * 60_000,
      })
        ? "н"
        : "д",
    )
    .join("");
  console.log(`  ${c.id.padEnd(14)}${row}`);
}

let mismatchMinutes = 0;
let firstMismatch = -1;
for (let m = 0; m < 1440; m++) {
  const at = midnightUtcMs + m * 60_000;
  const states = new Set(
    CITIES.map((c) =>
      resolveIsNight({
        lat: c.lat,
        lon: c.lon,
        timezone: ZONE,
        utcOffsetSeconds: offsetSeconds,
        nowMs: at,
      }),
    ),
  );
  if (states.size > 1) {
    mismatchMinutes++;
    if (firstMismatch < 0) firstMismatch = m;
  }
}

console.log(
  `\nГородов выше порога: ${overThreshold} из ${CITIES.length}` +
    `\nМинут рассогласования за сутки: ${mismatchMinutes}` +
    (firstMismatch >= 0 ? `, первое в ${hhmm(firstMismatch)}` : ""),
);

if (mismatchMinutes > 0) {
  console.error("\nПРОВАЛ: список внутренне противоречив");
  process.exit(1);
}
console.log("\nПРОЙДЕНО: все города переключаются одновременно");
