export type Season = "winter" | "warming" | "summer" | "cooling";

const NORTHERN: Season[] = [
  "winter",
  "winter",
  "warming",
  "warming",
  "warming",
  "summer",
  "summer",
  "summer",
  "cooling",
  "cooling",
  "cooling",
  "winter",
];

export const seasonOf = (latitude: number, at: Date = new Date()): Season =>
  NORTHERN[latitude < 0 ? (at.getUTCMonth() + 6) % 12 : at.getUTCMonth()];
