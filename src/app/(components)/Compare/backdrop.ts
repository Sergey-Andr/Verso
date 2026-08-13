import {
  CLEAR_CODES,
  RAIN_CODES,
  SNOW_CODES,
  STORM_CODES,
} from "@/app/(components)/Compare/sky";

export const FOG_CODES = new Set([45, 48]);
export const CLOUD_CODES = new Set([2, 3]);

export type BackdropKind = "stars" | "clouds" | "fog" | "glow";

export type Backdrop = {
  kind: BackdropKind;
  count: number;
  opacity: number;
  minSize: number;
  maxSize: number;
  top: number;
  height: number;
  seconds: number;
  color: string;
};

export type BackdropMark = {
  x: number;
  y: number;
  size: number;
  depth: number;
  phase: number;
};

const CLOUD_ASPECT = 117 / 77;

const NIGHT_DIM = 0.6;

const SEEDS: Record<BackdropKind, number> = {
  stars: 91,
  clouds: 7,
  fog: 23,
  glow: 41,
};

const BACKDROPS = {
  stars: {
    kind: "stars",
    count: 26,
    opacity: 0.6,
    minSize: 0.004,
    maxSize: 0.013,
    top: 0.04,
    height: 0.46,
    seconds: 0,
    color: "rgba(255,255,255,1)",
  },
  glow: {
    kind: "glow",
    count: 1,
    opacity: 0.34,
    minSize: 0.62,
    maxSize: 0.62,
    top: 0,
    height: 0,
    seconds: 0,
    color: "rgba(255,214,150,1)",
  },
  fog: {
    kind: "fog",
    count: 3,
    opacity: 0.26,
    minSize: 0.9,
    maxSize: 1.25,
    top: 0.42,
    height: 0.34,
    seconds: 130,
    color: "rgba(214,222,238,1)",
  },
  scattered: {
    kind: "clouds",
    count: 3,
    opacity: 0.24,
    minSize: 0.16,
    maxSize: 0.3,
    top: 0.02,
    height: 0.22,
    seconds: 58,
    color: "rgba(255,255,255,1)",
  },
  overcast: {
    kind: "clouds",
    count: 6,
    opacity: 0.3,
    minSize: 0.26,
    maxSize: 0.48,
    top: -0.02,
    height: 0.28,
    seconds: 78,
    color: "rgba(255,255,255,1)",
  },
  rain: {
    kind: "clouds",
    count: 5,
    opacity: 0.28,
    minSize: 0.26,
    maxSize: 0.46,
    top: -0.03,
    height: 0.26,
    seconds: 72,
    color: "rgba(255,255,255,1)",
  },
  snow: {
    kind: "clouds",
    count: 4,
    opacity: 0.3,
    minSize: 0.24,
    maxSize: 0.44,
    top: -0.03,
    height: 0.24,
    seconds: 84,
    color: "rgba(255,255,255,1)",
  },
  storm: {
    kind: "clouds",
    count: 6,
    opacity: 0.34,
    minSize: 0.3,
    maxSize: 0.52,
    top: -0.04,
    height: 0.28,
    seconds: 95,
    color: "rgba(255,255,255,1)",
  },
} as const satisfies Record<string, Backdrop>;

export const resolveBackdrop = (
  weatherCode: number,
  isNight: boolean,
): Backdrop => {
  const base = ((): Backdrop => {
    if (CLEAR_CODES.has(weatherCode))
      return isNight ? BACKDROPS.stars : BACKDROPS.glow;
    if (STORM_CODES.has(weatherCode)) return BACKDROPS.storm;
    if (SNOW_CODES.has(weatherCode)) return BACKDROPS.snow;
    if (RAIN_CODES.has(weatherCode)) return BACKDROPS.rain;
    if (FOG_CODES.has(weatherCode)) return BACKDROPS.fog;
    if (weatherCode === 2) return BACKDROPS.scattered;
    return BACKDROPS.overcast;
  })();

  if (!isNight || base.kind === "stars") return base;
  return { ...base, opacity: base.opacity * NIGHT_DIM };
};

const lcg = (seed: number) => {
  let value = seed;
  const next = () => {
    value = (value * 48271) % 2147483647;
    return value / 2147483647;
  };
  for (let skip = 0; skip < 12; skip += 1) next();
  return next;
};

export const backdropMarks = (backdrop: Backdrop): BackdropMark[] => {
  const random = lcg(SEEDS[backdrop.kind]);
  return Array.from({ length: backdrop.count }, () => {
    const depth = random();
    return {
      x: random(),
      y: backdrop.top + random() * backdrop.height,
      size: backdrop.minSize + depth * (backdrop.maxSize - backdrop.minSize),
      depth,
      phase: random(),
    };
  });
};

export const markOpacity = (backdrop: Backdrop, mark: BackdropMark): number =>
  Number((backdrop.opacity * (0.55 + 0.45 * mark.depth)).toFixed(3));

const lerp = (from: number, to: number, ratio: number): number =>
  from + (to - from) * ratio;

export const driftSeconds = (
  backdrop: Backdrop,
  windSpeed: number,
  mark: BackdropMark,
): number => {
  if (!backdrop.seconds) return 0;
  const wind = Math.min(Math.max(windSpeed, 0), 60);
  const own =
    lerp(backdrop.seconds, backdrop.seconds * 0.42, mark.depth) +
    (mark.phase - 0.5) * backdrop.seconds * 0.18;
  const windy = own / (1 + wind / 45);
  return Math.round(Math.min(Math.max(windy, 16), backdrop.seconds * 1.3));
};

export const cloudBlur = (mark: BackdropMark): number =>
  mark.depth < 0.28
    ? Number(lerp(1.4, 0.4, mark.depth / 0.28).toFixed(2))
    : 0;

export const cloudHeight = (width: number): number =>
  Math.round(width / CLOUD_ASPECT);

export const GLOW_RGB = "255,214,150";

export const glowLayer = (backdrop: Backdrop, mirrored: boolean): string =>
  `radial-gradient(circle at ${mirrored ? 78 : 22}% 16%, rgba(${GLOW_RGB},${backdrop.opacity}) 0%, rgba(${GLOW_RGB},0) 62%)`;
