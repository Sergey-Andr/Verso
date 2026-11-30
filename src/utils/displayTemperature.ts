import { isNightForDayAtHour, type DayLocation } from "@/utils/dayNight";
import { seasonOf } from "@/utils/season";

export type TemperatureRounding = "up" | "down" | "nearest";

export type TemperatureMoment = {
  latitude: number | null | undefined;
  at: Date;
  isNight: boolean;
};

const ROUND: Record<TemperatureRounding, (value: number) => number> = {
  up: Math.ceil,
  down: Math.floor,
  nearest: Math.round,
};

export const temperatureRounding = ({
  latitude,
  at,
  isNight,
}: TemperatureMoment): TemperatureRounding => {
  if (typeof latitude !== "number" || !Number.isFinite(latitude)) {
    return "nearest";
  }
  const season = seasonOf(latitude, at);
  if (season === "summer" && !isNight) return "up";
  if (season === "winter" && isNight) return "down";
  return "nearest";
};

export const roundTemperature = (
  value: number,
  rounding: TemperatureRounding,
): number => {
  const rounded = ROUND[rounding](value);
  return rounded === 0 ? 0 : rounded;
};

export const shownTemperature = (
  value: number,
  moment: TemperatureMoment,
): number => roundTemperature(value, temperatureRounding(moment));

export const dayMoment = (dateKey: string): Date =>
  new Date(`${dateKey}T12:00:00Z`);

export const shownDayMax = (
  value: number,
  latitude: number | null | undefined,
  dateKey: string,
): number =>
  shownTemperature(value, { latitude, at: dayMoment(dateKey), isNight: false });

export const shownDayMin = (
  value: number,
  latitude: number | null | undefined,
  dateKey: string,
): number =>
  shownTemperature(value, { latitude, at: dayMoment(dateKey), isNight: true });

export const dayHourMoment = (
  day: DayLocation,
  hour: number,
): TemperatureMoment => ({
  latitude: day.lat,
  at: dayMoment(day.date),
  isNight: isNightForDayAtHour(day, hour),
});
