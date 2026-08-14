import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import dayjs from "@/utils/dayjs";
import { fetchDetailedSummary } from "@/services/forecast";
import { resolveIsNight } from "@/utils/dayNight";
import {
  getDetailedIconName,
  getWeatherIconName,
} from "@/utils/getWeatherIcon";
import {
  temperatureDelta,
  SideFacts,
} from "@/app/(components)/Compare/utils/compareModel";
import {
  clampCaption,
  clampCity,
  compareVerdict,
} from "@/app/(components)/Compare/utils/compareText";
import CompareScene, { SceneSide } from "@/app/api/compare/scene";
import { RoleCategory } from "@/app/(components)/MyCities/types";
import { verifyWeather } from "@/app/api/compare/signature";
import { numberOrNull } from "@/utils/numberOrNull";
import { compareFrame } from "@/app/(components)/Compare/frame";
import uk from "@/locales/uk/translation.json";
import ru from "@/locales/ru/translation.json";
import en from "@/locales/en/translation.json";

export const runtime = "nodejs";

const CACHE_SECONDS = 900;

const DICTIONARIES: Record<string, any> = { uk, ru, en };

const HOUSES: Record<string, string> = {
  default: "shared/house.scene.png",
};

const houseFile = (id: string | null): string =>
  HOUSES[id ?? "default"] ?? HOUSES.default;

const CATEGORIES = new Set(["mine", "family", "friends", "places"]);

const category = (value: string | null): RoleCategory | undefined =>
  value && CATEGORIES.has(value) ? (value as RoleCategory) : undefined;

const asset = async (relative: string, mime: string): Promise<string> => {
  const file = await readFile(path.join(process.cwd(), "public", relative));
  return `data:${mime};base64,${file.toString("base64")}`;
};

const pngAsset = async (
  relative: string,
): Promise<{ src: string; ratio: number }> => {
  const file = await readFile(path.join(process.cwd(), "public", relative));
  const width = file.readUInt32BE(16);
  const height = file.readUInt32BE(20);

  return {
    src: `data:image/png;base64,${file.toString("base64")}`,
    ratio: height > 0 ? width / height : 1,
  };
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

const coordinate = (value: string | null, limit: number): number | null => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && Math.abs(parsed) <= limit ? parsed : null;
};

const inRange = (
  value: string | null,
  min: number,
  max: number,
): number | null => {
  const parsed = Number(value);
  return value !== null &&
    Number.isFinite(parsed) &&
    parsed >= min &&
    parsed <= max
    ? parsed
    : null;
};

const givenWeather = (
  params: URLSearchParams,
  suffix: "1" | "2",
  lat: number | null,
  lon: number | null,
): SideFacts | null => {
  const temperature = inRange(params.get(`t${suffix}`), -90, 60);
  const weatherCode = inRange(params.get(`c${suffix}`), 0, 99);
  const windSpeed = inRange(params.get(`w${suffix}`), 0, 200);
  const slot = Number(params.get(`sl${suffix}`));

  if (
    lat === null ||
    lon === null ||
    temperature === null ||
    weatherCode === null ||
    windSpeed === null
  ) {
    return null;
  }

  const weather = {
    temperature,
    weatherCode: Math.round(weatherCode),
    windSpeed,
    isNight: params.get(`n${suffix}`) === "1",
    windNow: inRange(params.get(`wn${suffix}`), 0, 200),
    apparentTemperature: inRange(params.get(`ap${suffix}`), -90, 70),
    humidity: inRange(params.get(`hu${suffix}`), 0, 100),
    uvIndexMax: inRange(params.get(`uv${suffix}`), 0, 20),
    tempMin: inRange(params.get(`lo${suffix}`), -90, 60),
    tempMax: inRange(params.get(`hi${suffix}`), -90, 60),
    precipitation: inRange(params.get(`pp${suffix}`), 0, 100),
    latitude: lat,
  };

  return verifyWeather(lat, lon, weather, slot, params.get(`sg${suffix}`))
    ? weather
    : null;
};

const buildHero = (
  dictionary: any,
  left: SideFacts,
  right: SideFacts,
  names: { left: string; right: string },
): string =>
  compareVerdict(left, right, names)
    .map((part) => translate(dictionary, part.key, part.vars))
    .filter(Boolean)
    .join(" ");

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;

  const points = (["1", "2"] as const).map((suffix) => {
    const lat = coordinate(params.get(`lat${suffix}`), 90);
    const lon = coordinate(params.get(`lon${suffix}`), 180);

    return {
      lat,
      lon,
      city: clampCity(params.get(`city${suffix}`)),
      caption: clampCaption(params.get(`cap${suffix}`)),
      captionIcon: category(params.get(`cat${suffix}`)),
      house: houseFile(params.get(`house${suffix}`)),
      given: givenWeather(params, suffix, lat, lon),
    };
  });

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
  const size = compareFrame(vertical);

  let facts: SideFacts[];
  try {
    facts = await Promise.all(
      points.map(async (point): Promise<SideFacts> => {
        if (point.given) return point.given;

        const summary = await fetchDetailedSummary({
          lat: point.lat as number,
          lon: point.lon as number,
          city: point.city,
          extended: true,
        });

        if (
          !Number.isFinite(summary.weatherCode) ||
          !Number.isFinite(summary.temperature)
        ) {
          throw new Error("incomplete summary");
        }

        return {
          weatherCode: summary.weatherCode,
          temperature: summary.temperature,
          windSpeed: Number(summary.windSpeed) || 0,
          isNight: resolveIsNight({
            lat: point.lat as number,
            lon: point.lon as number,
            timezone: summary.timezone,
            utcOffsetSeconds: summary.utcOffsetSeconds,
          }),
          windNow: summary.windNow,
          apparentTemperature: summary.apparentTemperature,
          humidity: summary.humidity,
          uvIndexMax: summary.uvIndexMax,
          tempMin: numberOrNull(summary.tempMin),
          tempMax: numberOrNull(summary.tempMax),
          precipitation: numberOrNull(summary.precipitation),
          latitude: point.lat as number,
        };
      }),
    );
  } catch {
    return new Response("forecast unavailable", { status: 503 });
  }

  const [logoAsset, cloudAsset, regular, bold] = await Promise.all([
    asset("logo.png", "image/png"),
    asset("weather/2.png", "image/png"),
    readFile(path.join(process.cwd(), "public", "fonts", "Inter-Regular.ttf")),
    readFile(path.join(process.cwd(), "public", "fonts", "Inter-Bold.ttf")),
  ]);

  const sides = await Promise.all(
    points.map(async (point, index) => {
      const fact = facts[index];
      const isNight = fact.isNight;
      const icon = getDetailedIconName(fact.weatherCode, isNight);
      const iconAsset = await pngAsset(
        `weather/${getWeatherIconName(fact.weatherCode, isNight)}.png`,
      );

      const side: SceneSide = {
        city: point.city,
        caption:
          point.caption ||
          (index === 0 ? translate(dictionary, "compare.me") : ""),
        captionIcon: point.captionIcon,
        temperature: fact.temperature,
        state: translate(dictionary, `weather.${fact.weatherCode}.description`),
        icon: iconAsset.src,
        iconRatio: iconAsset.ratio,
        iconSun: icon.sun
          ? await asset(`weather/${isNight ? "0.night" : "0"}.png`, "image/png")
          : undefined,
        house: await asset(point.house, "image/png"),
        isNight,
        weatherCode: fact.weatherCode,
      };

      return side;
    }),
  );

  const hero = buildHero(dictionary, facts[0], facts[1], {
    left: sides[0].city,
    right: sides[1].city,
  });

  return new ImageResponse(
    (
      <CompareScene
        left={sides[0]}
        right={sides[1]}
        hero={hero}
        date={dayjs().locale(language).format("D MMMM YYYY")}
        logo={logoAsset}
        cloud={cloudAsset}
        vertical={vertical}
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
