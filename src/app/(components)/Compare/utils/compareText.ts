import {
  pickActivity,
  pickHero,
  Side,
  SideFacts,
} from "@/app/(components)/Compare/utils/compareModel";

export const CITY_MAX_LENGTH = 40;
export const CAPTION_MAX_LENGTH = 24;

export const clampText = (value: string | null, max: number): string =>
  (value ?? "").replace(/\s+/g, " ").trim().slice(0, max);

export const clampCity = (value: string | null): string =>
  clampText(value, CITY_MAX_LENGTH);

export const clampCaption = (value: string | null): string =>
  clampText(value, CAPTION_MAX_LENGTH);

export type VerdictPart = {
  key: string;
  vars: Record<string, string | number>;
};

export const compareVerdict = (
  left: SideFacts,
  right: SideFacts,
  names: Record<Side, string>,
): VerdictPart[] => {
  const hero = pickHero(left, right);

  if (hero.kind === "storm") {
    return [{ key: "compare.hero_storm", vars: { name: names[hero.side] } }];
  }

  const winner: Side | null =
    hero.kind === "precipitation"
      ? hero.dry
      : hero.kind === "temperature"
        ? hero.warm
        : hero.kind === "daynight"
          ? hero.day
          : null;

  const verdict: VerdictPart =
    hero.kind === "precipitation"
      ? { key: "compare.hero_dry", vars: { name: names[hero.dry] } }
      : hero.kind === "temperature"
        ? {
            key: "compare.hero_warmer",
            vars: { degrees: hero.degrees, name: names[hero.warm] },
          }
        : hero.kind === "daynight"
          ? {
              key: "compare.hero_night",
              vars: { night: names[hero.night], day: names[hero.day] },
            }
          : { key: "compare.hero_same", vars: {} };

  const activity = pickActivity(left, right);
  if (!activity) return [verdict];

  return [
    verdict,
    activity.side === winner
      ? { key: `compare.hero_${activity.kind}_same`, vars: {} }
      : {
          key: `compare.hero_${activity.kind}`,
          vars: { name: names[activity.side] },
        },
  ];
};
