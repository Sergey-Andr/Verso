import type { CountryAffinity } from "@/services/citySearch/types";

export const TYPO_PENALTY = 2.5;
export const PREFIX_PENALTY = 1;
export const RESULT_LIMIT = 10;

export type Rankable = {
  countryCode?: string;
  population?: number;
  typos: number;
  whole: boolean;
};

export const searchScore = (item: Rankable, affinity: CountryAffinity) =>
  (affinity[item.countryCode?.toUpperCase() ?? ""] ?? 0) +
  Math.log10((item.population ?? 0) + 10) -
  TYPO_PENALTY * item.typos -
  (item.whole ? 0 : PREFIX_PENALTY);

const isExact = (item: Rankable) => item.typos === 0 && item.whole;

export const rankResults = <T extends Rankable>(
  items: T[],
  affinity: CountryAffinity,
  limit = RESULT_LIMIT,
): T[] => {
  const sorted = items
    .map((item, order) => ({ item, order, score: searchScore(item, affinity) }))
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map(({ item }) => item);

  const top = sorted.slice(0, limit);
  const missingExact = sorted.slice(limit).filter(isExact);
  for (const exact of missingExact) {
    const replace = top.findLastIndex((item) => !isExact(item));
    if (replace < 0) break;
    top.splice(replace, 1);
    top.push(exact);
  }
  return top;
};
