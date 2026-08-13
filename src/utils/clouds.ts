const mulberry32 = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const CLOUD_COUNT = 8;

export const CLOUD_TOP_MIN = 4;
export const CLOUD_TOP_MAX = 74;

export const CLOUD_SOURCE = "/weather/2.png";
export const CLOUD_WIDTH = 117;
export const CLOUD_HEIGHT = 77;

export type Cloud = {
  id: number;
  topPct: number;
  widthPct: number;
  opacity: number;
  driftDuration: number;
  driftDelay: number;
  bobDuration: number;
  bobDelay: number;
  bobAmp: number;
  blur: number;
  z: number;
};

export const CLOUDS: Cloud[] = ((): Cloud[] => {
  const rand = mulberry32(20260703);
  const jitter = (amount: number) => (rand() - 0.5) * amount;

  return Array.from({ length: CLOUD_COUNT }, (_, id): Cloud => {
    const depth = rand();
    const driftDuration = clamp(lerp(46, 20, depth) + jitter(8), 16, 60);

    return {
      id,
      topPct: lerp(CLOUD_TOP_MIN, CLOUD_TOP_MAX, rand()),
      widthPct: clamp(lerp(9, 26, depth) + jitter(4), 7, 30),
      opacity: clamp(lerp(0.28, 0.8, depth) + jitter(0.12), 0.2, 0.85),
      driftDuration,
      driftDelay: -rand() * driftDuration,
      bobDuration: lerp(4, 9, rand()),
      bobDelay: -rand() * 9,
      bobAmp: lerp(3, 9, depth) + Math.abs(jitter(2)),
      blur: depth < 0.28 ? lerp(1.4, 0.4, depth / 0.28) : 0,
      z: Math.round(depth * 100),
    };
  });
})();

export const cloudStartX = (cloud: Cloud, widthPct = cloud.widthPct): number => {
  const passed = Math.abs(cloud.driftDelay) / cloud.driftDuration;
  return 100 - passed * (100 + widthPct * 1.1);
};
