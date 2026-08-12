import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import dayjs from "@/utils/dayjs";
import { fetchDetailedSummary } from "@/services/forecast";
import { resolveIsNight } from "@/utils/dayNight";
import { getDetailedIconName } from "@/utils/getWeatherIcon";
import {
  compareMetrics,
  pickActivity,
  pickHero,
  temperatureDelta,
  MetricFacts,
  SideFacts,
} from "@/app/(components)/Compare/utils/compareModel";
import CompareScene, { SceneRow, SceneSide } from "@/app/api/compare/scene";
import { compareFrame } from "@/app/(components)/Compare/frame";
import uk from "@/locales/uk/translation.json";
import ru from "@/locales/ru/translation.json";
import en from "@/locales/en/translation.json";

export const runtime = "nodejs";

const CAPTION_MAX_LENGTH = 14;
const CITY_MAX_LENGTH = 40;
const CACHE_SECONDS = 900;

const DICTIONARIES: Record<string, any> = { uk, ru, en };

const HOUSES: Record<string, string> = {
  default: "shared/house.scene.png",
};

const houseFile = (id: string | null): string =>
  HOUSES[id ?? "default"] ?? HOUSES.default;

const asset = async (relative: string, mime: string): Promise<string> => {
  const file = await readFile(path.join(process.cwd(), "public", relative));
  return `data:${mime};base64,${file.toString("base64")}`;
};

const translate = (
  dictionary: any,
  key: string,
  vars: Record<string, string | number> = {},
): string => {
  const raw = key
    .split(".")
    .reduce((node, part) => (node == null ? node : node[part]), dictionary);
  if (typeof raw !== "string") return "";
  return raw.replace(/{{(\w+)}}/g, (_, name) => String(vars[name] ?? ""));
};

const clean = (value: string | null, max: number): string =>
  (value ?? "").replace(/\s+/g, " ").trim().slice(0, max);

const coordinate = (value: string | null, limit: number): number | null => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && Math.abs(parsed) <= limit ? parsed : null;
};

const localTime = (utcOffsetSeconds?: number): string => {
  if (!Number.isFinite(utcOffsetSeconds)) return "";
  const shifted = new Date(Date.now() + (utcOffsetSeconds as number) * 1000);
  const hours = String(shifted.getUTCHours()).padStart(2, "0");
  const minutes = String(shifted.getUTCMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
};

const buildHero = (
  dictionary: any,
  left: SideFacts,
  right: SideFacts,
  names: { left: string; right: string },
): string => {
  const name = (side: "left" | "right") => names[side];
  const hero = pickHero(left, right);

  if (hero.kind === "storm") {
    return translate(dictionary, "compare.hero_storm", {
      name: name(hero.side),
    });
  }

  const winner: "left" | "right" | null =
    hero.kind === "precipitation"
      ? hero.dry
      : hero.kind === "temperature"
        ? hero.warm
        : hero.kind === "daynight"
          ? hero.day
          : null;

  const verdict = (() => {
    switch (hero.kind) {
      case "precipitation":
        return translate(dictionary, "compare.hero_dry", {
          name: name(hero.dry),
        });
      case "temperature":
        return translate(dictionary, "compare.hero_warmer", {
          degrees: hero.degrees,
          name: name(hero.warm),
        });
      case "daynight":
        return translate(dictionary, "compare.hero_night", {
          night: name(hero.night),
          day: name(hero.day),
        });
      default:
        return translate(dictionary, "compare.hero_same");
    }
  })();

  const activity = pickActivity(left, right);
  const suggestion = activity
    ? activity.side === winner
      ? translate(dictionary, `compare.hero_${activity.kind}_same`)
      : translate(dictionary, `compare.hero_${activity.kind}`, {
          name: name(activity.side),
        })
    : "";

  return [verdict, suggestion].filter(Boolean).join(" ");
};

const metricRows = (
  dictionary: any,
  left: MetricFacts,
  right: MetricFacts,
): SceneRow[] => {
  const kmh = translate(dictionary, "measures.km");

  const text = (facts: MetricFacts, key: string): string => {
    if (key === "rain") {
      return Number.isFinite(facts.precipitation)
        ? `${Math.round(facts.precipitation)}%`
        : "—";
    }
    if (key === "wind") {
      return Number.isFinite(facts.windSpeed)
        ? `${Math.round(facts.windSpeed)} ${kmh}`
        : "—";
    }
    return Number.isFinite(facts.tempMax) && Number.isFinite(facts.tempMin)
      ? `${Math.round(facts.tempMax)}° / ${Math.round(facts.tempMin)}°`
      : "—";
  };

  return compareMetrics(left, right).map((metric) => ({
    label: translate(dictionary, `compare.metric_${metric.key}`),
    left: text(left, metric.key),
    right: text(right, metric.key),
    notable: metric.notable,
  }));
};

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;

  const points = (["1", "2"] as const).map((suffix) => ({
    lat: coordinate(params.get(`lat${suffix}`), 90),
    lon: coordinate(params.get(`lon${suffix}`), 180),
    city: clean(params.get(`city${suffix}`), CITY_MAX_LENGTH),
    caption: clean(params.get(`cap${suffix}`), CAPTION_MAX_LENGTH),
    house: houseFile(params.get(`house${suffix}`)),
  }));

  if (
    points.some(
      (point) => point.lat === null || point.lon === null || !point.city,
    )
  ) {
    return new Response("bad request", { status: 400 });
  }

  const language = ["uk", "ru", "en"].includes(params.get("lang") ?? "")
    ? (params.get("lang") as string)
    : "uk";
  const dictionary = DICTIONARIES[language];
  const vertical = params.get("v") === "1";
  const scale = params.get("s") === "2" ? 2 : 1;
  const size = compareFrame(vertical, scale);

  let summaries;
  try {
    summaries = await Promise.all(
      points.map((point) =>
        fetchDetailedSummary({
          lat: point.lat as number,
          lon: point.lon as number,
          city: point.city,
        }),
      ),
    );
  } catch {
    return new Response("forecast unavailable", { status: 503 });
  }

  if (
    summaries.some(
      (summary) =>
        !Number.isFinite(summary.weatherCode) ||
        !Number.isFinite(summary.temperature),
    )
  ) {
    return new Response("forecast unavailable", { status: 503 });
  }

  const [logoAsset, regular, bold] = await Promise.all([
    asset("logo.png", "image/png"),
    readFile(path.join(process.cwd(), "public", "fonts", "Inter-Regular.ttf")),
    readFile(path.join(process.cwd(), "public", "fonts", "Inter-Bold.ttf")),
  ]);

  const sides = await Promise.all(
    points.map(async (point, index) => {
      const summary = summaries[index];
      const isNight = resolveIsNight({
        lat: point.lat as number,
        lon: point.lon as number,
        timezone: summary.timezone,
        utcOffsetSeconds: summary.utcOffsetSeconds,
      });
      const icon = getDetailedIconName(summary.weatherCode, isNight);

      const side: SceneSide = {
        city: point.city,
        caption:
          point.caption ||
          (index === 0 ? translate(dictionary, "compare.me") : ""),
        temperature: summary.temperature,
        state: translate(
          dictionary,
          `weather.${summary.weatherCode}.description`,
        ),
        time: localTime(summary.utcOffsetSeconds),
        icon: await asset(`weather/${icon.code}.png`, "image/png"),
        iconSun: icon.sun
          ? await asset(`weather/${isNight ? "0.night" : "0"}.png`, "image/png")
          : undefined,
        house: await asset(point.house, "image/png"),
        isNight,
        weatherCode: summary.weatherCode,
      };

      return side;
    }),
  );

  const facts: SideFacts[] = sides.map((side, index) => ({
    weatherCode: side.weatherCode,
    temperature: side.temperature,
    windSpeed: Number(summaries[index].windSpeed) || 0,
    isNight: side.isNight,
  }));

  const metrics: MetricFacts[] = summaries.map((summary) => ({
    precipitation: Number(summary.precipitation),
    windSpeed: Number(summary.windSpeed),
    tempMax: Number(summary.tempMax),
    tempMin: Number(summary.tempMin),
  }));

  const hero = buildHero(dictionary, facts[0], facts[1], {
    left: sides[0].city,
    right: sides[1].city,
  });

  return new ImageResponse(
    (
      <CompareScene
        left={sides[0]}
        right={sides[1]}
        rows={metricRows(dictionary, metrics[0], metrics[1])}
        hero={hero}
        date={dayjs().locale(language).format("D MMMM YYYY")}
        logo={logoAsset}
        vertical={vertical}
        scale={scale}
        delta={temperatureDelta(facts[0], facts[1])}
      />
    ),
    {
      ...size,
      headers: {
        "Cache-Control": `public, max-age=0, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=${CACHE_SECONDS}`,
      },
      fonts: [
        { name: "Inter", data: regular, weight: 400, style: "normal" },
        { name: "Inter", data: bold, weight: 700, style: "normal" },
      ],
    },
  );
}
