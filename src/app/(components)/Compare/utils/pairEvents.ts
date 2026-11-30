import type { SideFacts } from "@/app/(components)/Compare/utils/compareModel";
import type { DayEvent } from "@/app/(components)/Compare/utils/dayEvents";
import { seasonOf } from "@/app/(components)/Compare/utils/sideMode";

export type PairEventId =
  | "time_gap"
  | "season_gap"
  | "converging"
  | "diverging"
  | "sky_gap";

export type PairEvent = { id: PairEventId; hours?: number };

const TIME_GAP_HOURS = 3;
const SECONDS_IN_HOUR = 3600;

const known = (value: number | null | undefined): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

const holds = (events: DayEvent[], id: string): boolean =>
  events.some((event) => event.id === id);

export const localHour = (
  facts: SideFacts,
  at: Date = new Date(),
): number | null => {
  const offset = known(facts.utcOffset);
  if (offset === null) return null;

  const shifted = new Date(at.getTime() + offset * 1000);
  return shifted.getUTCHours() + shifted.getUTCMinutes() / 60;
};

export const pairEvents = (
  left: { facts: SideFacts; events: DayEvent[] },
  right: { facts: SideFacts; events: DayEvent[] },
  at: Date = new Date(),
): PairEvent[] => {
  const found: PairEvent[] = [];

  const leftOffset = known(left.facts.utcOffset);
  const rightOffset = known(right.facts.utcOffset);

  if (leftOffset !== null && rightOffset !== null) {
    const hours = Math.round(
      Math.abs(leftOffset - rightOffset) / SECONDS_IN_HOUR,
    );
    if (hours >= TIME_GAP_HOURS) found.push({ id: "time_gap", hours });
  }

  if (
    seasonOf(left.facts.latitude ?? 0, at) !==
    seasonOf(right.facts.latitude ?? 0, at)
  ) {
    found.push({ id: "season_gap" });
  }

  const clearAndGrey =
    (holds(left.events, "clear_day") && holds(right.events, "grey_day")) ||
    (holds(left.events, "grey_day") && holds(right.events, "clear_day"));

  if (clearAndGrey) found.push({ id: "sky_gap" });

  const leftWarmer = left.facts.temperature > right.facts.temperature;
  const warmer = leftWarmer ? left : right;
  const colder = leftWarmer ? right : left;

  if (
    holds(warmer.events, "tomorrow_colder") ||
    holds(colder.events, "tomorrow_warmer")
  ) {
    found.push({ id: "converging" });
  } else if (
    holds(warmer.events, "tomorrow_warmer") ||
    holds(colder.events, "tomorrow_colder")
  ) {
    found.push({ id: "diverging" });
  }

  return found;
};
