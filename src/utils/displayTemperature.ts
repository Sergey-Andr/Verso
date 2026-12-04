export type TemperatureRounding = "up" | "down" | "nearest";

const WARM_FIRST_MONTH = 4;
const WARM_LAST_MONTH = 9;

const ROUND: Record<TemperatureRounding, (value: number) => number> = {
  up: Math.ceil,
  down: Math.floor,
  nearest: Math.round,
};

export const isWarmSeason = (dateKey: string): boolean => {
  const month = Number(dateKey.slice(5, 7));
  return month >= WARM_FIRST_MONTH && month <= WARM_LAST_MONTH;
};

export const temperatureRounding = (dateKey: string): TemperatureRounding =>
  isWarmSeason(dateKey) ? "up" : "down";

export const roundTemperature = (
  value: number,
  rounding: TemperatureRounding,
): number => {
  const rounded = ROUND[rounding](value);
  return rounded === 0 ? 0 : rounded;
};

export const shownTemperature = (value: number, dateKey: string): number =>
  roundTemperature(value, temperatureRounding(dateKey));

export const dateKeyAt = (at: Date, utcOffsetSeconds?: number | null): string =>
  new Date(
    at.getTime() +
      (typeof utcOffsetSeconds === "number" && Number.isFinite(utcOffsetSeconds)
        ? utcOffsetSeconds * 1000
        : 0),
  )
    .toISOString()
    .slice(0, 10);
