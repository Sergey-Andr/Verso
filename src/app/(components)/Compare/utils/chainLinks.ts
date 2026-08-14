import type { DayEventId } from "@/app/(components)/Compare/utils/dayEvents";
import type {
  Season,
  SideMode,
} from "@/app/(components)/Compare/utils/sideMode";

export type LinkRole =
  | "gap"
  | "sign"
  | "numbers"
  | "culprit"
  | "burden"
  | "adviceLoser"
  | "turn"
  | "adviceWinner"
  | "caveat";

export type LinkTopic =
  | "gap"
  | "sign"
  | "numbers"
  | "wind"
  | "feels"
  | "sun"
  | "night"
  | "adviceLoser"
  | "adviceWinner"
  | "turn"
  | "time";

export type LinkText = { uk: string; ru: string; en: string };

export type Link = {
  id: string;
  role: LinkRole;
  topic: LinkTopic;
  seasons?: Season[];
  loserModes?: SideMode[];
  winnerModes?: SideMode[];
  needsLoser?: DayEventId[];
  needsWinner?: DayEventId[];
  minGap?: number;
  loserWarmer?: boolean;
  silences?: LinkRole[];
  text: LinkText;
};

export const ROLE_ORDER: LinkRole[] = [
  "gap",
  "sign",
  "numbers",
  "culprit",
  "burden",
  "adviceLoser",
  "caveat",
  "turn",
  "adviceWinner",
];

export const ROLE_JOIN: Record<LinkRole, string> = {
  gap: "",
  sign: " — ",
  numbers: ": ",
  culprit: ". ",
  burden: ", ",
  adviceLoser: ". ",
  turn: ". ",
  adviceWinner: ": ",
  caveat: ", ",
};

export const REQUIRED_ROLES: LinkRole[] = ["gap", "turn"];

export const ROLE_PRIORITY: LinkRole[] = [
  "numbers",
  "adviceLoser",
  "adviceWinner",
  "sign",
  "burden",
  "culprit",
  "caveat",
];

export const LINKS: Link[] = [
  {
    id: "gap_loser_warmer",
    role: "gap",
    topic: "gap",
    minGap: 5,
    loserWarmer: true,
    text: {
      ru: "{a} сегодня теплее на {d}°",
      uk: "{a} сьогодні тепліше на {d}°",
      en: "{a} is {d}° warmer today",
    },
  },
  {
    id: "gap_winner_warmer",
    role: "gap",
    topic: "gap",
    minGap: 5,
    loserWarmer: false,
    text: {
      ru: "{a} сегодня прохладнее на {d}°",
      uk: "{a} сьогодні прохолодніше на {d}°",
      en: "{a} is {d}° cooler today",
    },
  },
  {
    id: "gap_bakes",
    role: "gap",
    topic: "gap",
    loserModes: ["scorch"],
    winnerModes: ["brisk", "warm", "beach"],
    silences: ["sign"],
    text: {
      ru: "{a} печёт, {b} дышит",
      uk: "{a} пече, {b} дихає",
      en: "{a} bakes, {b} breathes",
    },
  },
  {
    id: "gap_between",
    role: "gap",
    topic: "gap",
    minGap: 3,
    text: {
      ru: "Между вами {d}°",
      uk: "Між вами {d}°",
      en: "{d}° between you",
    },
  },
  {
    id: "sign_not_a_plus",
    role: "sign",
    topic: "sign",
    seasons: ["summer"],
    loserModes: ["scorch"],
    text: {
      ru: "и это не в плюс",
      uk: "і це не на користь",
      en: "and that is not a good thing",
    },
  },
  {
    id: "sign_little_joy",
    role: "sign",
    topic: "sign",
    seasons: ["summer"],
    loserModes: ["scorch"],
    text: {
      ru: "и радости в этом мало",
      uk: "і радості з того мало",
      en: "and there is little joy in it",
    },
  },
  {
    id: "numbers_against",
    role: "numbers",
    topic: "numbers",
    text: {
      ru: "{tw} против {tc}",
      uk: "{tw} проти {tc}",
      en: "{tw} against {tc}",
    },
  },
  {
    id: "numbers_and",
    role: "numbers",
    topic: "numbers",
    text: { ru: "{tw} и {tc}", uk: "{tw} і {tc}", en: "{tw} and {tc}" },
  },
  {
    id: "culprit_wind",
    role: "culprit",
    topic: "wind",
    needsLoser: ["windless"],
    text: {
      ru: "{a} стоит совсем без ветра — вот и вся разница",
      uk: "{a} стоїть зовсім без вітру — ось і вся різниця",
      en: "{a} sits with no wind at all, and that is the whole difference",
    },
  },
  {
    id: "culprit_humidity",
    role: "culprit",
    topic: "feels",
    needsLoser: ["muggy"],
    text: {
      ru: "Дело не в градусах, а во влажности",
      uk: "Річ не в градусах, а у вологості",
      en: "It is the humidity, not the degrees",
    },
  },
  {
    id: "culprit_sun",
    role: "culprit",
    topic: "sun",
    needsLoser: ["shade_reading"],
    text: {
      ru: "{a} ещё и под открытым солнцем",
      uk: "{a} ще й під відкритим сонцем",
      en: "{a} is out under an open sun as well",
    },
  },
  {
    id: "burden_feels",
    role: "burden",
    topic: "feels",
    needsLoser: ["feels_hotter"],
    text: {
      ru: "ощущается как {fa}",
      uk: "відчувається як {fa}",
      en: "feels like {fa}",
    },
  },
  {
    id: "burden_shade",
    role: "burden",
    topic: "sun",
    needsLoser: ["shade_reading"],
    text: {
      ru: "{ta} — это ещё в тени",
      uk: "{ta} — це ще в тіні",
      en: "{ta} is the shade reading",
    },
  },
  {
    id: "burden_windless",
    role: "burden",
    topic: "wind",
    needsLoser: ["windless"],
    text: {
      ru: "ветра нет совсем",
      uk: "вітру немає зовсім",
      en: "with no wind at all",
    },
  },
  {
    id: "burden_night",
    role: "burden",
    topic: "night",
    needsLoser: ["tropical_night"],
    text: {
      ru: "и ночью не отпустит ниже {loa}",
      uk: "і вночі не відпустить нижче {loa}",
      en: "and the night stays above {loa}",
    },
  },
  {
    id: "advice_shade",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["scorch"],
    text: {
      ru: "До вечера лучше в тени",
      uk: "До вечора краще в тіні",
      en: "Stay in the shade until evening",
    },
  },
  {
    id: "advice_stay_in",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["scorch"],
    text: {
      ru: "На улицу лучше не выходить",
      uk: "На вулицю краще не виходити",
      en: "Better not to go outside",
    },
  },
  {
    id: "advice_errands",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["scorch"],
    text: {
      ru: "Выходить только по делу",
      uk: "Виходити лише у справі",
      en: "Go out only if you must",
    },
  },
  {
    id: "turn_wins",
    role: "turn",
    topic: "turn",
    text: {
      ru: "{b} сегодня в выигрыше",
      uk: "{b} сьогодні у виграші",
      en: "{b} has the better day",
    },
  },
  {
    id: "turn_other_story",
    role: "turn",
    topic: "turn",
    text: {
      ru: "А вот {b} — другое дело",
      uk: "А от {b} — інша річ",
      en: "{b}, on the other hand",
    },
  },
  {
    id: "turn_with",
    role: "turn",
    topic: "turn",
    text: {
      ru: "{b} — {tb} и ветер",
      uk: "{b} — {tb} і вітер",
      en: "{b} — {tb} and a breeze",
    },
    needsWinner: ["windy"],
  },
  {
    id: "winner_walk_day",
    role: "adviceWinner",
    topic: "adviceWinner",
    winnerModes: ["warm", "beach"],
    text: {
      ru: "гулять можно весь день",
      uk: "гуляти можна цілий день",
      en: "a walk works all day",
    },
  },
  {
    id: "winner_park",
    role: "adviceWinner",
    topic: "adviceWinner",
    winnerModes: ["brisk", "warm"],
    text: {
      ru: "в парк — самое время",
      uk: "до парку — саме час",
      en: "the park is the place to be",
    },
  },
  {
    id: "winner_windbreaker",
    role: "adviceWinner",
    topic: "adviceWinner",
    winnerModes: ["brisk"],
    text: {
      ru: "гулять хорошо, ветровки хватит",
      uk: "гуляти добре, вітрівки вистачить",
      en: "good for a walk with a light jacket",
    },
  },
  {
    id: "caveat_wind_rises",
    role: "caveat",
    topic: "time",
    needsLoser: ["wind_rises"],
    text: {
      ru: "и окна лучше держать закрытыми до {h}",
      uk: "і вікна краще тримати зачиненими до {h}",
      en: "and the windows are better kept shut until {h}",
    },
  },
  {
    id: "caveat_relief",
    role: "caveat",
    topic: "time",
    needsLoser: ["evening_relief"],
    text: {
      ru: "к {h} наконец отпустит",
      uk: "до {h} нарешті відпустить",
      en: "it finally eases off by {h}",
    },
  },
  {
    id: "caveat_uv_peak",
    role: "caveat",
    topic: "sun",
    needsLoser: ["uv_peak"],
    text: {
      ru: "а солнце будет злым до {h}",
      uk: "а сонце буде злим до {h}",
      en: "and the sun stays harsh until {h}",
    },
  },
];
