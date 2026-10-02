import {
  Cloud,
  CLOUD_POOL,
  CLOUD_TOP_MAX,
  CLOUD_TOP_MIN,
} from "@/utils/clouds";
import {
  CLEAR_CODES,
  RAIN_CODES,
  SNOW_CODES,
  STORM_CODES,
} from "@/app/(components)/Compare/sky";

export const FOG_CODES = new Set([45, 48]);

export type Backdrop =
  | { kind: "glow"; opacity: number }
  | { kind: "clouds"; count: number; opacity: number }
  | { kind: "fog"; count: number; opacity: number; color: string }
  | {
      kind: "stars";
      count: number;
      opacity: number;
      minSize: number;
      maxSize: number;
      top: number;
      height: number;
      color: string;
    };

export type BackdropMark = {
  x: number;
  y: number;
  size: number;
  depth: number;
  phase: number;
};

const NIGHT_DIM = 0.6;

const STARS: Backdrop = {
  kind: "stars",
  count: 26,
  opacity: 0.6,
  minSize: 0.004,
  maxSize: 0.013,
  top: 0.04,
  height: 0.46,
  color: "rgba(255,255,255,1)",
};

const GLOW: Backdrop = { kind: "glow", opacity: 0.34 };

const FOG: Backdrop = {
  kind: "fog",
  count: 3,
  opacity: 0.5,
  color: "rgba(214,222,238,1)",
};

const LIGHT: Backdrop = { kind: "clouds", count: 2, opacity: 0.4 };
const SCATTERED: Backdrop = { kind: "clouds", count: 4, opacity: 0.55 };
const OVERCAST: Backdrop = { kind: "clouds", count: 8, opacity: 0.8 };
const RAIN: Backdrop = { kind: "clouds", count: 6, opacity: 0.75 };
const SNOW: Backdrop = { kind: "clouds", count: 5, opacity: 0.8 };
const STORM: Backdrop = { kind: "clouds", count: 8, opacity: 0.85 };

const dim = (layer: Backdrop, isNight: boolean): Backdrop =>
  !isNight || layer.kind === "stars"
    ? layer
    : { ...layer, opacity: layer.opacity * NIGHT_DIM };

export const resolveBackdrop = (
  weatherCode: number,
  isNight: boolean,
): Backdrop[] => {
  const clear = isNight ? STARS : GLOW;

  const layers = ((): Backdrop[] => {
    if (weatherCode === 1) return [clear, LIGHT];
    if (CLEAR_CODES.has(weatherCode)) return [clear];
    if (STORM_CODES.has(weatherCode)) return [STORM];
    if (SNOW_CODES.has(weatherCode)) return [SNOW];
    if (RAIN_CODES.has(weatherCode)) return [RAIN];
    if (FOG_CODES.has(weatherCode)) return [FOG];
    if (weatherCode === 2) return [SCATTERED];
    return [OVERCAST];
  })();

  return layers.map((layer) => dim(layer, isNight));
};

export const cloudLayer = (
  layers: Backdrop[],
): Extract<Backdrop, { kind: "clouds" }> | null =>
  (layers.find((layer) => layer.kind === "clouds") as
    | Extract<Backdrop, { kind: "clouds" }>
    | undefined) ?? null;

const lcg = (seed: number) => {
  let value = seed;
  const next = () => {
    value = (value * 48271) % 2147483647;
    return value / 2147483647;
  };
  for (let skip = 0; skip < 12; skip += 1) next();
  return next;
};

export const backdropMarks = (
  backdrop: Extract<Backdrop, { kind: "stars" }>,
): BackdropMark[] => {
  const random = lcg(91);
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

export const markOpacity = (opacity: number, mark: BackdropMark): number =>
  Number((opacity * (0.55 + 0.45 * mark.depth)).toFixed(3));

export const GLOW_RGB = "255,214,150";

export const glowLayer = (backdrop: Backdrop, mirrored: boolean): string =>
  `radial-gradient(circle at ${mirrored ? 78 : 22}% 16%, rgba(${GLOW_RGB},${backdrop.opacity}) 0%, rgba(${GLOW_RGB},0) 62%)`;

export const FOG_ASPECT = "6 / 1";

export const COMPARE_GAP_PX = 12;

export const SCENE_CLOUD_SCALE = 0.5;

export type PanelSpan = "left" | "right";

export const sharesOneSky = (left: Backdrop[], right: Backdrop[]): boolean => {
  const a = cloudLayer(left);
  const b = cloudLayer(right);

  return (
    a !== null &&
    b !== null &&
    a.count === b.count &&
    a.opacity === b.opacity &&
    left.length === right.length
  );
};

export const SCENE_CLOUD_BAND = 25;

const cloudRatio = (topPct: number): number =>
  (topPct - CLOUD_TOP_MIN) / (CLOUD_TOP_MAX - CLOUD_TOP_MIN);

export const sceneCloudTop = (topPct: number): number =>
  cloudRatio(topPct) * SCENE_CLOUD_BAND;

export const spanCount = (count: number, span: PanelSpan | null): number =>
  Math.min(CLOUD_POOL.length, span ? count * 2 : count);

export const sceneCloudLeft = (
  cloud: Cloud,
  index: number,
  count: number,
  widthPct: number,
): number => {
  const slot = 100 / count;
  const room = Math.max(0, slot - widthPct);
  const inside = Math.abs(cloud.driftDelay) / cloud.driftDuration;

  return Math.min(index * slot + inside * room, Math.max(0, 100 - widthPct));
};

export const SCENE_FOG_TOP = 46;
export const SCENE_FOG_BAND = 28;

export const sceneFogTop = (topPct: number): number =>
  SCENE_FOG_TOP + cloudRatio(topPct) * SCENE_FOG_BAND;
