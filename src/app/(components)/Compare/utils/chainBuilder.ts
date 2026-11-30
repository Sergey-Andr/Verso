import type { SideFacts } from "@/app/(components)/Compare/utils/compareModel";
import { shownSideTemperature } from "@/app/(components)/Compare/utils/compareModel";
import { EVENT_TOPIC } from "@/app/(components)/Compare/utils/dayEvents";
import type {
  DayEvent,
  DayEventId,
  Tomorrow,
} from "@/app/(components)/Compare/utils/dayEvents";
import {
  LINKS,
  REQUIRED_ROLES,
  CONNECTIVE_START,
  ROLE_JOIN,
  ROLE_ORDER,
  ROLE_SETS,
  FLIPPED_ORDER,
  FLIPPED_REQUIRED,
  SAME_ORDER,
  SAME_PRIORITY,
  SAME_REQUIRED,
  NIGHT_ORDER,
  NIGHT_PRIORITY,
  NIGHT_REQUIRED,
} from "@/app/(components)/Compare/utils/chainLinks";
import {
  localHour,
  pairEvents,
} from "@/app/(components)/Compare/utils/pairEvents";
import type { PairEvent } from "@/app/(components)/Compare/utils/pairEvents";
import type {
  Link,
  LinkRole,
  LinkTopic,
} from "@/app/(components)/Compare/utils/chainLinks";
import {
  classifySide,
  feelsLike,
} from "@/app/(components)/Compare/utils/sideMode";
import type { SideMode } from "@/app/(components)/Compare/utils/sideMode";
import { seasonOf } from "@/utils/season";
import type { Season } from "@/utils/season";

export type ChainLanguage = "uk" | "ru" | "en";

export type ChainSide = {
  name: string;
  facts: SideFacts;
  events: DayEvent[];
  tomorrow?: Tomorrow | null;
  sunriseHour?: number | null;
};

export type ChainInput = {
  left: ChainSide;
  right: ChainSide;
  language: ChainLanguage;
  seed: number;
  at?: Date;
  budget?: number;
  edge?: number;
};

export const CHAIN_BUDGET = 250;

export const CHAIN_EDGE = 0.5;

export const ALIKE_GAP = 3;

export const EVENT_FIRST_ROLES = new Set<LinkRole>([
  "adviceLoser",
  "adviceWinner",
  "extraLoser",
  "caveat",
  "culprit",
  "burden",
]);

export const OUTDOOR_RANK: Record<SideMode, number> = {
  beach: 5,
  warm: 4,
  brisk: 3,
  chilly: 2,
  snow: 2,
  wet: 1,
  fog: 1,
  scorch: 1,
  slush: 0,
  frost: 0,
  ice: -1,
  night: -1,
  storm: -2,
};

const degrees = (value: number): string =>
  `${value > 0 ? "+" : ""}${Math.round(value)}°`;

const clock = (hour: number): string => `${hour}:00`;

const spanOf = (
  events: DayEvent[],
  ids: string[] | undefined,
): DayEvent | null => {
  if (!ids) return null;

  let best: DayEvent | null = null;
  for (const id of ids) {
    const found = events.find((event) => event.id === id);
    if (found?.at === undefined) continue;
    if (best === null || (found.weight ?? 0) > (best.weight ?? 0)) best = found;
  }

  return best;
};

const has = (events: DayEvent[], ids: string[] | undefined): boolean =>
  !ids || ids.every((id) => events.some((event) => event.id === id));

const conditions = (link: Link): DayEventId[] => [
  ...(link.needsLoser ?? []),
  ...(link.needsWinner ?? []),
];

export const SKELETON_ROLES = new Set<LinkRole>([
  "gap",
  "sign",
  "numbers",
  "turn",
  "back",
]);

export const subjectsOf = (link: Link): LinkTopic[] =>
  SKELETON_ROLES.has(link.role)
    ? [link.topic]
    : [
        ...new Set<LinkTopic>([
          link.topic,
          ...conditions(link).map((id) => EVENT_TOPIC[id]),
        ]),
      ];

type Ranked = {
  loser: ChainSide;
  winner: ChainSide;
  loserMode: SideMode;
  winnerMode: SideMode;
  season: Season;
  gap: number;
  loserWarmer: boolean;
  pair: PairEvent[];
  alike: boolean;
  nightSplit: boolean;
  tomorrowMode: SideMode | null;
  at: Date;
  seed: number;
};

const tomorrowModeOf = (side: ChainSide, season: Season): SideMode | null => {
  const next = side.tomorrow;
  if (!next || next.weatherCode === null || next.tempMax === null) return null;

  return classifySide(
    {
      weatherCode: next.weatherCode,
      temperature: next.tempMax,
      windSpeed: 0,
      isNight: false,
      tempMin: next.tempMin,
      tempMax: next.tempMax,
      latitude: side.facts.latitude,
      utcOffset: side.facts.utcOffset,
    },
    season,
  );
};

const rank = (input: ChainInput): Ranked | null => {
  const at = input.at ?? new Date();
  const season = seasonOf(input.left.facts.latitude ?? 0, at);
  const rightSeason = seasonOf(input.right.facts.latitude ?? 0, at);
  const leftMode = classifySide(input.left.facts, season);
  const rightMode = classifySide(input.right.facts, rightSeason);

  if (leftMode === "storm" || rightMode === "storm") return null;

  const nightSplit =
    (leftMode === "night") !== (rightMode === "night");

  const leftRank = OUTDOOR_RANK[leftMode];
  const rightRank = OUTDOOR_RANK[rightMode];
  const leftShown = shownSideTemperature(input.left.facts, at);
  const rightShown = shownSideTemperature(input.right.facts, at);
  const degrees = Math.abs(leftShown - rightShown);
  const leftLoses = nightSplit
    ? leftMode === "night"
    : leftRank === rightRank
      ? leftShown <= rightShown
      : leftRank < rightRank;
  const loser = leftLoses ? input.left : input.right;
  const winner = leftLoses ? input.right : input.left;

  return {
    loser,
    winner,
    loserMode: leftLoses ? leftMode : rightMode,
    winnerMode: leftLoses ? rightMode : leftMode,
    nightSplit,
    tomorrowMode: nightSplit
      ? tomorrowModeOf(loser, leftLoses ? season : rightSeason)
      : null,
    season,
    gap: degrees,
    loserWarmer:
      shownSideTemperature(loser.facts, at) >
      shownSideTemperature(winner.facts, at),
    pair: pairEvents(input.left, input.right, at),
    alike: !nightSplit && leftRank === rightRank && degrees < ALIKE_GAP,
    at,
    seed: input.seed,
  };
};

const fits = (link: Link, ranked: Ranked): boolean => {
  if (link.seasons && !link.seasons.includes(ranked.season)) return false;
  if (link.loserModes && !link.loserModes.includes(ranked.loserMode)) {
    return false;
  }
  if (link.winnerModes && !link.winnerModes.includes(ranked.winnerMode)) {
    return false;
  }
  if (link.minGap !== undefined && ranked.gap < link.minGap) return false;
  if (
    link.tomorrowModes &&
    (ranked.tomorrowMode === null ||
      !link.tomorrowModes.includes(ranked.tomorrowMode))
  ) {
    return false;
  }
  if (
    link.loserWarmer !== undefined &&
    link.loserWarmer !== ranked.loserWarmer
  ) {
    return false;
  }
  if (!has(ranked.loser.events, link.needsLoser)) return false;
  if (!has(ranked.winner.events, link.needsWinner)) return false;
  if (
    link.needsPair &&
    !link.needsPair.every((id) => ranked.pair.some((event) => event.id === id))
  ) {
    return false;
  }
  return true;
};

const slotsOf = (ranked: Ranked): Record<string, string> => {
  const low = ranked.loser.facts.tempMin;
  const here = localHour(ranked.loser.facts, ranked.at);
  const there = localHour(ranked.winner.facts, ranked.at);
  const next = ranked.loser.tomorrow;
  const dawn = ranked.loser.sunriseHour;

  return {
    a: ranked.loser.name,
    b: ranked.winner.name,
    ta: degrees(ranked.loser.facts.temperature),
    tb: degrees(ranked.winner.facts.temperature),
    fa: degrees(feelsLike(ranked.loser.facts)),
    fb: degrees(feelsLike(ranked.winner.facts)),
    tw: degrees(
      Math.max(ranked.loser.facts.temperature, ranked.winner.facts.temperature),
    ),
    tc: degrees(
      Math.min(ranked.loser.facts.temperature, ranked.winner.facts.temperature),
    ),
    d: String(ranked.gap),
    loa: low === null || low === undefined ? "" : degrees(low),
    la: here === null ? "" : clock(Math.floor(here)),
    lb: there === null ? "" : clock(Math.floor(there)),
    tna:
      next?.tempMin === null || next?.tempMin === undefined
        ? ""
        : degrees(next.tempMin),
    txa:
      next?.tempMax === null || next?.tempMax === undefined
        ? ""
        : degrees(next.tempMax),
    sa:
      dawn === null || dawn === undefined ? "" : clock(Math.floor(dawn)),
  };
};

const slotsIn = (text: string): string[] =>
  [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]);

const timedOf = (link: Link, ranked: Ranked): DayEvent | null =>
  spanOf(ranked.loser.events, link.needsLoser) ??
  spanOf(ranked.winner.events, link.needsWinner);

const filled = (
  link: Link,
  ranked: Ranked,
  slots: Record<string, string>,
): boolean => {
  const timed = timedOf(link, ranked);

  return slotsIn(link.text.ru).every((key) => {
    if (key === "h") return timed?.at !== undefined;
    if (key === "h2") return timed?.until !== undefined;
    return (slots[key] ?? "") !== "";
  });
};

const render = (
  link: Link,
  ranked: Ranked,
  slots: Record<string, string>,
  language: ChainLanguage,
): string => {
  const timed = timedOf(link, ranked);
  const hours: Record<string, string> = {
    h: timed?.at === undefined ? "" : clock(timed.at),
    h2: timed?.until === undefined ? "" : clock(timed.until),
  };

  return link.text[language].replace(
    /\{(\w+)\}/g,
    (_, key: string) => hours[key] ?? slots[key] ?? "",
  );
};

const capitalize = (value: string): string =>
  value.charAt(0).toUpperCase() + value.slice(1);

const lowerFirst = (value: string): string =>
  value.charAt(0).toLowerCase() + value.slice(1);

const mix = (seed: number, salt: number): number => {
  let value = (seed * 0x9e3779b1 + salt * 0x85ebca6b) >>> 0;
  value ^= value >>> 15;
  value = Math.imul(value, 0x2545f491) >>> 0;
  value ^= value >>> 13;
  return value >>> 0;
};

const pickJoin = (
  role: LinkRole,
  language: ChainLanguage,
  body: string,
  seed: number,
  salt: number,
): string => {
  const join = ROLE_JOIN[language][role];
  const options = CONNECTIVE_START[language].test(body)
    ? join.plain
    : join.linked;
  return options[mix(seed, salt + 0x1000) % options.length];
};

const assemble = (
  chosen: Map<LinkRole, Link>,
  ranked: Ranked,
  slots: Record<string, string>,
  language: ChainLanguage,
  order: LinkRole[],
): string => {
  let out = "";

  for (const [index, role] of order.entries()) {
    const link = chosen.get(role);
    if (!link) continue;

    const body = render(link, ranked, slots, language);
    const glued = link.form === "phrase" || link.form === "tail";
    const join =
      out === ""
        ? ""
        : glued
          ? " "
          : pickJoin(role, language, body, ranked.seed, index);
    const opensSentence = out === "" || /[.!?]\s*$/.test(join);
    const named = link.text[language].trimStart().startsWith("{");

    out +=
      join +
      (opensSentence ? capitalize(body) : named ? body : lowerFirst(body));
  }

  return out.endsWith(".") ? out : `${out}.`;
};

const weightOf = (link: Link, ranked: Ranked): number => {
  const top = (events: DayEvent[], ids: DayEventId[] | undefined): number =>
    (ids ?? []).reduce((best, id) => {
      const found = events.find((event) => event.id === id);
      return Math.max(best, found?.weight ?? 0);
    }, 0);

  return Math.max(
    top(ranked.loser.events, link.needsLoser),
    top(ranked.winner.events, link.needsWinner),
  );
};

const SHARE_STEPS = 10000;

const pick = (
  options: Link[],
  seed: number,
  salt: number,
  ranked: Ranked,
  edge: number,
): Link => {
  if (edge <= 0) return options[mix(seed, salt) % options.length];

  const shares = options.map((link) => (1 + weightOf(link, ranked)) ** edge);
  const total = shares.reduce((sum, share) => sum + share, 0);
  let point = ((mix(seed, salt) % SHARE_STEPS) / SHARE_STEPS) * total;

  for (const [index, share] of shares.entries()) {
    point -= share;
    if (point < 0) return options[index];
  }

  return options[options.length - 1];
};

export const roleOptions = (input: ChainInput): Record<string, number> => {
  const ranked = rank(input);
  if (!ranked) return {};

  const slots = slotsOf(ranked);
  const order = ranked.nightSplit
    ? NIGHT_ORDER
    : ranked.alike
      ? SAME_ORDER
      : ROLE_ORDER;

  const eligible = LINKS.filter(
    (link) => fits(link, ranked) && filled(link, ranked, slots),
  );

  return Object.fromEntries(
    order.map((role) => [
      role,
      eligible.filter((link) => link.role === role).length,
    ]),
  );
};

type Chain = {
  ranked: Ranked;
  chosen: Map<LinkRole, Link>;
  slots: Record<string, string>;
  order: LinkRole[];
};

const runChain = (input: ChainInput): Chain | null => {
  const ranked = rank(input);
  if (!ranked) return null;

  const budget = input.budget ?? CHAIN_BUDGET;
  const slots = slotsOf(ranked);
  const flipped =
    !ranked.nightSplit && !ranked.alike && mix(input.seed, 0x3000) % 3 === 0;
  const order = ranked.nightSplit
    ? NIGHT_ORDER
    : ranked.alike
      ? SAME_ORDER
      : flipped
        ? FLIPPED_ORDER
        : ROLE_ORDER;
  const required = ranked.nightSplit
    ? NIGHT_REQUIRED
    : ranked.alike
      ? SAME_REQUIRED
      : flipped
        ? FLIPPED_REQUIRED
        : REQUIRED_ROLES;
  const priority = ranked.nightSplit
    ? NIGHT_PRIORITY
    : ranked.alike
      ? SAME_PRIORITY
      : ROLE_SETS[mix(input.seed, 0x2000) % ROLE_SETS.length];
  const eligible = LINKS.filter(
    (link) => fits(link, ranked) && filled(link, ranked, slots),
  );
  const chosen = new Map<LinkRole, Link>();
  const topics = new Set<string>();

  const silenced = new Set<LinkRole>();

  const rendered = new Set(order);

  const take = (role: LinkRole, salt: number): boolean => {
    if (silenced.has(role)) return false;
    if (!rendered.has(role)) return false;

    const options = eligible.filter(
      (link) =>
        link.role === role &&
        !subjectsOf(link).some((subject) => topics.has(subject)),
    );
    if (!options.length) return false;

    const specific = EVENT_FIRST_ROLES.has(role)
      ? options.filter(
          (link) => link.needsLoser?.length || link.needsWinner?.length,
        )
      : [];
    const pool = specific.length ? specific : options;
    const link = pick(pool, input.seed, salt, ranked, input.edge ?? CHAIN_EDGE);
    chosen.set(role, link);
    subjectsOf(link).forEach((subject) => topics.add(subject));
    link.silences?.forEach((muted) => silenced.add(muted));
    return true;
  };

  for (const [index, role] of required.entries()) {
    if (!take(role, index)) return null;
  }

  for (const [index, role] of priority.entries()) {
    if (!take(role, index)) continue;

    if (assemble(chosen, ranked, slots, input.language, order).length > budget) {
      const link = chosen.get(role) as Link;
      chosen.delete(role);
      subjectsOf(link).forEach((subject) => topics.delete(subject));
    }
  }

  return { ranked, chosen, slots, order };
};

export const buildChain = (input: ChainInput): string | null => {
  const chain = runChain(input);
  if (!chain) return null;

  return assemble(
    chain.chosen,
    chain.ranked,
    chain.slots,
    input.language,
    chain.order,
  );
};

export const chainParts = (input: ChainInput): string[] => {
  const chain = runChain(input);
  if (!chain) return [];

  return chain.order
    .map((role) => chain.chosen.get(role))
    .filter((link): link is Link => Boolean(link))
    .map((link) => render(link, chain.ranked, chain.slots, input.language));
};
