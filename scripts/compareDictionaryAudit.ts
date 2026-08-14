import { LINKS } from "@/app/(components)/Compare/utils/chainLinks";
import type { LinkRole } from "@/app/(components)/Compare/utils/chainLinks";
import { EVENT_TOPIC } from "@/app/(components)/Compare/utils/dayEvents";
import type { DayEventId } from "@/app/(components)/Compare/utils/dayEvents";
import type { SideMode } from "@/app/(components)/Compare/utils/sideMode";

const MODES: SideMode[] = [
  "storm",
  "night",
  "frost",
  "snow",
  "slush",
  "wet",
  "scorch",
  "beach",
  "warm",
  "brisk",
  "chilly",
];

const RARE = new Set<DayEventId>([
  "blizzard",
  "black_ice",
  "morning_ice",
  "deep_frost",
  "heavy_rain",
  "gusts",
  "deep_snow",
]);

const SEASONAL = new Set<DayEventId>([
  "tropical_night",
  "first_frost_risk",
  "night_frost",
  "indian_summer",
  "thaw",
  "early_dark",
  "short_day",
  "long_day",
  "snowfall",
  "long_rain",
  "morning_fog",
  "fickle_day",
  "rain_window",
  "sun_break",
]);

const used = new Set(
  LINKS.flatMap((link) => [
    ...(link.needsLoser ?? []),
    ...(link.needsWinner ?? []),
  ]),
);

const bucket = (id: DayEventId): string =>
  RARE.has(id) ? "редкое" : SEASONAL.has(id) ? "сезонное" : "частое";

const all = Object.keys(EVENT_TOPIC) as DayEventId[];

console.log(`звеньев: ${LINKS.length}, событий: ${all.length}`);

console.log("\nсобытия по классам — всего / со звеном:");
for (const kind of ["частое", "сезонное", "редкое"]) {
  const list = all.filter((id) => bucket(id) === kind);
  const covered = list.filter((id) => used.has(id));
  console.log(`  ${kind}: ${list.length} / ${covered.length}`);
}

console.log("\nсобытия без единого звена:");
for (const kind of ["частое", "сезонное", "редкое"]) {
  const mute = all.filter((id) => bucket(id) === kind && !used.has(id));
  if (mute.length) console.log(`  ${kind}: ${mute.join(", ")}`);
}

const byMode = (role: LinkRole, key: "loserModes" | "winnerModes") =>
  MODES.map((mode) => {
    const own = LINKS.filter(
      (link) => link.role === role && link[key]?.includes(mode),
    ).length;
    return `${mode}:${own}`;
  }).join("  ");

console.log("\nсоветы, привязанные к режиму (без учёта событийных):");
console.log(`  проигравшему  ${byMode("adviceLoser", "loserModes")}`);
console.log(`  выигравшему   ${byMode("adviceWinner", "winnerModes")}`);

console.log("\nзвенья с сезонным условием:");
const seasoned = LINKS.filter((link) => link.seasons);
console.log(
  seasoned.length
    ? seasoned.map((link) => `${link.id} (${link.seasons})`).join(", ")
    : "  нет",
);
