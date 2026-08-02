const RHUMBS = [
  "north",
  "north_east",
  "east",
  "south_east",
  "south",
  "south_west",
  "west",
  "north_west",
] as const;

export type Rhumb = (typeof RHUMBS)[number];

export const windRhumb = (degrees: number): Rhumb => {
  if (!Number.isFinite(degrees)) return "north";
  const normalized = ((degrees % 360) + 360) % 360;
  return RHUMBS[Math.round(normalized / 45) % 8];
};

export const windDirectionShortKey = (degrees: number): string =>
  `panel.wind_direction.${windRhumb(degrees)}`;

export const windDirectionFullKey = (degrees: number): string =>
  `wind_direction_full.${windRhumb(degrees)}`;
