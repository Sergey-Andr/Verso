import type { DayEventId } from "@/app/(components)/Compare/utils/dayEvents";
import type { PairEventId } from "@/app/(components)/Compare/utils/pairEvents";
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
  | "extraLoser"
  | "turn"
  | "adviceWinner"
  | "caveat"
  | "same"
  | "sameTime"
  | "sameAdvice"
  | "nightGap"
  | "nightTurn"
  | "nightFrame"
  | "nightDawn"
  | "nightTomorrow";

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
  | "home"
  | "body"
  | "turn"
  | "time"
  | "same"
  | "dawn"
  | "tomorrow"
  | "temp"
  | "precip"
  | "rain"
  | "frost"
  | "sky"
  | "daylight"
  | "season";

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
  needsPair?: PairEventId[];
  minGap?: number;
  tomorrowModes?: SideMode[];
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
  "extraLoser",
  "caveat",
  "turn",
  "adviceWinner",
];

export type RoleJoin = { linked: string[]; plain: string[] };

export const CONNECTIVE_START: Record<string, RegExp> = {
  ru: /^(и|а|но|зато|только|разве|правда|при этом)(?=[\s,]|$)/i,
  uk: /^(і|й|а|але|зате|тільки|хіба|правда|при цьому)(?=[\s,]|$)/i,
  en: /^(and|but|though|only|except|still)(?=[\s,]|$)/i,
};

export const ROLE_JOIN: Record<string, Record<LinkRole, RoleJoin>> = {
  ru: {
    gap: { linked: [""], plain: [""] },
    sign: {
      linked: [" — ", ", и ", ", а ", ", причём ", ", и это "],
      plain: [" — ", ", "],
    },
    numbers: {
      linked: [": ", " — ", ", а именно ", ", это ", " — это "],
      plain: [": ", " — "],
    },
    culprit: {
      linked: [", а ", ". ", ", и ", ", но ", ". И ", ", при этом "],
      plain: [", "],
    },
    burden: {
      linked: [", ", ", к тому же ", " и ", ", причём ", ", да и ", ", а ещё "],
      plain: [", "],
    },
    adviceLoser: {
      linked: [
        ", поэтому ",
        ", так что ",
        ". Поэтому ",
        ", а значит, ",
        ". Так что ",
        ". И поэтому ",
      ],
      plain: [", "],
    },
    extraLoser: {
      linked: [", и ещё ", ", заодно ", ", при этом ", ", а ещё ", ", и заодно "],
      plain: [", "],
    },
    caveat: {
      linked: [", но ", ", правда, ", ", зато ", ", хотя ", ", впрочем, "],
      plain: [", "],
    },
    turn: {
      linked: [". А вот ", ". Зато ", ". А ", ". А между тем ", ". Тем временем "],
      plain: [". "],
    },
    adviceWinner: {
      linked: [", так что ", " — ", ": ", ", и поэтому ", ", а значит, ", ", и "],
      plain: [", "],
    },
    same: { linked: [""], plain: [""] },
    sameTime: { linked: [" — ", ", "], plain: [" — ", ", "] },
    sameAdvice: {
      linked: [", так что ", ". ", ", поэтому ", ", и ", ", а значит, "],
      plain: [", "],
    },
    nightGap: { linked: [""], plain: [""] },
    nightTurn: {
      linked: [". ", ". А ", ". Тем временем "],
      plain: [". "],
    },
    nightFrame: {
      linked: [", и ", ". ", ", а ", ", при этом ", ". И "],
      plain: [", "],
    },
    nightDawn: {
      linked: [", а ", ", и ", ". ", ", зато "],
      plain: [", "],
    },
    nightTomorrow: {
      linked: [". ", ", а ", ", и ", ". Зато "],
      plain: [", "],
    },
  },
  uk: {
    gap: { linked: [""], plain: [""] },
    sign: {
      linked: [" — ", ", і ", ", а ", ", причому ", ", і це "],
      plain: [" — ", ", "],
    },
    numbers: {
      linked: [": ", " — ", ", а саме ", ", це ", " — це "],
      plain: [": ", " — "],
    },
    culprit: {
      linked: [", а ", ". ", ", і ", ", але ", ". І ", ", при цьому "],
      plain: [", "],
    },
    burden: {
      linked: [", ", ", до того ж ", " і ", ", причому ", ", та й ", ", а ще "],
      plain: [", "],
    },
    adviceLoser: {
      linked: [
        ", тому ",
        ", тож ",
        ". Тому ",
        ", а отже, ",
        ". Тож ",
        ". І тому ",
      ],
      plain: [", "],
    },
    extraLoser: {
      linked: [", і ще ", ", заразом ", ", при цьому ", ", а ще ", ", і заразом "],
      plain: [", "],
    },
    caveat: {
      linked: [", але ", ", правда, ", ", зате ", ", хоча ", ", утім, "],
      plain: [", "],
    },
    turn: {
      linked: [". А от ", ". Зате ", ". А ", ". А тим часом ", ". Тим часом "],
      plain: [". "],
    },
    adviceWinner: {
      linked: [", тож ", " — ", ": ", ", і тому ", ", а отже, ", ", і "],
      plain: [", "],
    },
    same: { linked: [""], plain: [""] },
    sameTime: { linked: [" — ", ", "], plain: [" — ", ", "] },
    sameAdvice: {
      linked: [", тож ", ". ", ", тому ", ", і ", ", а отже, "],
      plain: [", "],
    },
    nightGap: { linked: [""], plain: [""] },
    nightTurn: {
      linked: [". ", ". А ", ". Тим часом "],
      plain: [". "],
    },
    nightFrame: {
      linked: [", і ", ". ", ", а ", ", при цьому ", ". І "],
      plain: [", "],
    },
    nightDawn: {
      linked: [", а ", ", і ", ". ", ", зате "],
      plain: [", "],
    },
    nightTomorrow: {
      linked: [". ", ", а ", ", і ", ". Зате "],
      plain: [", "],
    },
  },
  en: {
    gap: { linked: [""], plain: [""] },
    sign: {
      linked: [" — ", ", and ", ", and that is "],
      plain: [" — ", ", "],
    },
    numbers: {
      linked: [": ", " — ", ", namely ", ", that is "],
      plain: [": ", " — "],
    },
    culprit: {
      linked: [", and ", ". ", " — ", ", but ", ". And "],
      plain: [", "],
    },
    burden: { linked: [", ", ", and ", " — ", ", plus "], plain: [", "] },
    adviceLoser: {
      linked: [", so ", ". So ", ", and so ", ". Therefore "],
      plain: [", "],
    },
    extraLoser: {
      linked: [", and also ", ", meanwhile ", ", and ", ", plus "],
      plain: [", "],
    },
    caveat: {
      linked: [", but ", ", though ", " — still, ", ", although ", ", yet "],
      plain: [", "],
    },
    turn: {
      linked: [". Meanwhile ", ". Then again ", ". By contrast "],
      plain: [". "],
    },
    adviceWinner: {
      linked: [", so ", " — ", ": ", ", and so ", ", which means "],
      plain: [", "],
    },
    same: { linked: [""], plain: [""] },
    sameTime: { linked: [" — ", ", "], plain: [" — ", ", "] },
    sameAdvice: {
      linked: [", so ", ". ", ", and so ", ", and "],
      plain: [", "],
    },
    nightGap: { linked: [""], plain: [""] },
    nightTurn: {
      linked: [". ", ". Meanwhile ", ". And "],
      plain: [". "],
    },
    nightFrame: {
      linked: [", and ", ". ", " — ", ", while "],
      plain: [", "],
    },
    nightDawn: {
      linked: [", and ", ". ", " — "],
      plain: [", "],
    },
    nightTomorrow: {
      linked: [". ", ", and ", ". Then "],
      plain: [", "],
    },
  },
};

export const REQUIRED_ROLES: LinkRole[] = ["gap", "turn"];

export const NIGHT_ORDER: LinkRole[] = [
  "nightGap",
  "nightFrame",
  "nightDawn",
  "nightTomorrow",
  "nightTurn",
  "adviceWinner",
];
export const NIGHT_REQUIRED: LinkRole[] = ["nightGap"];
export const NIGHT_PRIORITY: LinkRole[] = [
  "nightFrame",
  "nightTurn",
  "adviceWinner",
  "nightTomorrow",
  "nightDawn",
];

export const SAME_ORDER: LinkRole[] = ["same", "sameTime", "sameAdvice"];
export const SAME_REQUIRED: LinkRole[] = ["same"];
export const SAME_PRIORITY: LinkRole[] = ["sameTime", "sameAdvice"];

export const ROLE_PRIORITY: LinkRole[] = [
  "numbers",
  "adviceLoser",
  "adviceWinner",
  "caveat",
  "extraLoser",
  "sign",
  "burden",
  "culprit",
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
    id: "gap_kind_frost_mild",
    role: "gap",
    topic: "gap",
    loserModes: ["frost"],
    winnerModes: ["brisk", "warm", "beach"],
    text: {
      ru: "{a} в морозе, {b} в тепле",
      uk: "{a} у морозі, {b} у теплі",
      en: "{a} is in frost, {b} is in the warm",
    },
  },
  {
    id: "gap_kind_frost_chilly",
    role: "gap",
    topic: "gap",
    loserModes: ["frost"],
    winnerModes: ["chilly", "overcast", "crisp"],
    text: {
      ru: "{a} в морозе, {b} просто в прохладе",
      uk: "{a} у морозі, {b} просто у прохолоді",
      en: "{a} is in frost, {b} only in the chill",
    },
  },
  {
    id: "gap_kind_frost_snow",
    role: "gap",
    topic: "gap",
    loserModes: ["frost"],
    winnerModes: ["snow"],
    text: {
      ru: "{a} в сухом морозе, {b} под снегом",
      uk: "{a} у сухому морозі, {b} під снігом",
      en: "{a} is in dry frost, {b} under snow",
    },
  },
  {
    id: "gap_kind_frost_wet",
    role: "gap",
    topic: "gap",
    loserModes: ["frost"],
    winnerModes: ["wet", "downpour", "drizzle"],
    text: {
      ru: "{a} в морозе, {b} под дождём",
      uk: "{a} у морозі, {b} під дощем",
      en: "{a} is in frost, {b} under rain",
    },
  },
  {
    id: "gap_kind_frost_scorch",
    role: "gap",
    topic: "gap",
    loserModes: ["frost"],
    winnerModes: ["scorch"],
    text: {
      ru: "{a} в морозе, {b} в пекле",
      uk: "{a} у морозі, {b} у спеці",
      en: "{a} is in frost, {b} in blazing heat",
    },
  },
  {
    id: "gap_kind_slush_mild",
    role: "gap",
    topic: "gap",
    loserModes: ["slush"],
    winnerModes: ["brisk", "warm", "beach"],
    text: {
      ru: "{a} в слякоти, {b} в тепле",
      uk: "{a} у сльоті, {b} у теплі",
      en: "{a} is in slush, {b} is in the warm",
    },
  },
  {
    id: "gap_kind_slush_chilly",
    role: "gap",
    topic: "gap",
    loserModes: ["slush"],
    winnerModes: ["chilly", "overcast", "crisp"],
    text: {
      ru: "{a} в слякоти, {b} в сухой прохладе",
      uk: "{a} у сльоті, {b} у сухій прохолоді",
      en: "{a} is in slush, {b} in dry chill",
    },
  },
  {
    id: "gap_kind_slush_snow",
    role: "gap",
    topic: "gap",
    loserModes: ["slush"],
    winnerModes: ["snow"],
    text: {
      ru: "{a} в слякоти, {b} под сухим снегом",
      uk: "{a} у сльоті, {b} під сухим снігом",
      en: "{a} is in slush, {b} under dry snow",
    },
  },
  {
    id: "gap_kind_slush_wet",
    role: "gap",
    topic: "gap",
    loserModes: ["slush"],
    winnerModes: ["wet", "downpour", "drizzle"],
    text: {
      ru: "{a} в слякоти, {b} просто под дождём",
      uk: "{a} у сльоті, {b} просто під дощем",
      en: "{a} is in slush, {b} just under rain",
    },
  },
  {
    id: "gap_kind_slush_scorch",
    role: "gap",
    topic: "gap",
    loserModes: ["slush"],
    winnerModes: ["scorch"],
    text: {
      ru: "{a} в слякоти, {b} в пекле",
      uk: "{a} у сльоті, {b} у спеці",
      en: "{a} is in slush, {b} in blazing heat",
    },
  },
  {
    id: "gap_kind_wet_mild",
    role: "gap",
    topic: "gap",
    loserModes: ["wet", "downpour", "drizzle"],
    winnerModes: ["brisk", "warm", "beach"],
    text: {
      ru: "{a} под дождём, {b} в сухом тепле",
      uk: "{a} під дощем, {b} у сухому теплі",
      en: "{a} is under rain, {b} in dry warmth",
    },
  },
  {
    id: "gap_kind_wet_chilly",
    role: "gap",
    topic: "gap",
    loserModes: ["wet", "downpour", "drizzle"],
    winnerModes: ["chilly", "overcast", "crisp"],
    text: {
      ru: "{a} под дождём, {b} в сухой прохладе",
      uk: "{a} під дощем, {b} у сухій прохолоді",
      en: "{a} is under rain, {b} in dry chill",
    },
  },
  {
    id: "gap_kind_wet_snow",
    role: "gap",
    topic: "gap",
    loserModes: ["wet", "downpour", "drizzle"],
    winnerModes: ["snow"],
    text: {
      ru: "{a} под дождём, {b} под снегом",
      uk: "{a} під дощем, {b} під снігом",
      en: "{a} is under rain, {b} under snow",
    },
  },
  {
    id: "gap_kind_scorch_chilly",
    role: "gap",
    topic: "gap",
    loserModes: ["scorch"],
    winnerModes: ["chilly", "overcast", "crisp"],
    text: {
      ru: "{a} печёт, {b} в прохладе",
      uk: "{a} пече, {b} у прохолоді",
      en: "{a} bakes, {b} is in the chill",
    },
  },
  {
    id: "gap_kind_scorch_snow",
    role: "gap",
    topic: "gap",
    loserModes: ["scorch"],
    winnerModes: ["snow"],
    text: {
      ru: "{a} печёт, {b} под снегом",
      uk: "{a} пече, {b} під снігом",
      en: "{a} bakes, {b} is under snow",
    },
  },
  {
    id: "gap_kind_chilly_mild",
    role: "gap",
    topic: "gap",
    loserModes: ["chilly"],
    winnerModes: ["brisk", "warm", "beach"],
    text: {
      ru: "{a} в прохладе, {b} в тепле",
      uk: "{a} у прохолоді, {b} у теплі",
      en: "{a} is in the chill, {b} is in the warm",
    },
  },
  {
    id: "gap_kind_snow_mild",
    role: "gap",
    topic: "gap",
    loserModes: ["snow"],
    winnerModes: ["brisk", "warm", "beach"],
    text: {
      ru: "{a} под снегом, {b} в тепле",
      uk: "{a} під снігом, {b} у теплі",
      en: "{a} is under snow, {b} is in the warm",
    },
  },
  {
    id: "gap_kind_brisk_warmer",
    role: "gap",
    topic: "gap",
    loserModes: ["brisk", "crisp", "overcast"],
    winnerModes: ["warm", "beach"],
    text: {
      ru: "{a} ещё в куртке, {b} уже без неё",
      uk: "{a} ще в куртці, {b} вже без неї",
      en: "{a} still needs a jacket, {b} does not",
    },
  },
  {
    id: "gap_kind_warm_beach",
    role: "gap",
    topic: "gap",
    loserModes: ["warm"],
    winnerModes: ["beach"],
    text: {
      ru: "{a} в обычном тепле, {b} в купальной погоде",
      uk: "{a} у звичайному теплі, {b} у купальній погоді",
      en: "{a} is plain warm, {b} is swimming weather",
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
      ru: "До вечера лучше в тени, иначе к ночи разболится голова",
      uk: "До вечора краще в тіні, інакше до ночі розболиться голова",
      en: "Shade until evening, or the night comes with a headache",
    },
  },
  {
    id: "advice_stay_in",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["scorch"],
    text: {
      ru: "На улицу лучше не выходить, если не хочется солнечного удара",
      uk: "На вулицю краще не виходити, якщо не хочеться сонячного удару",
      en: "Better not to go outside unless a heatstroke sounds fun",
    },
  },
  {
    id: "advice_errands",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["scorch"],
    text: {
      ru: "Выходить только по делу и ненадолго",
      uk: "Виходити лише у справі й ненадовго",
      en: "Out only for what cannot wait, and not for long",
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
      ru: "{b} — совсем другое дело",
      uk: "{b} — зовсім інша річ",
      en: "{b} is a different story",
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
    winnerModes: ["brisk", "warm", "crisp"],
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
    winnerModes: ["brisk", "crisp", "overcast"],
    text: {
      ru: "гулять хорошо, ветровки хватит",
      uk: "гуляти добре, вітрівки вистачить",
      en: "good for a walk with a light jacket",
    },
  },
  {
    id: "caveat_wind_rises",
    role: "caveat",
    topic: "home",
    needsLoser: ["wind_rises"],
    text: {
      ru: "и до {h} окна открывать бесполезно, воздух стоит",
      uk: "і до {h} вікна відчиняти марно, повітря стоїть",
      en: "and before {h} opening the windows is pointless, the air just sits",
    },
  },
  {
    id: "caveat_relief",
    role: "caveat",
    topic: "time",
    needsLoser: ["evening_relief"],
    text: {
      ru: "к {h} наконец отпустит — вот тогда и выходить",
      uk: "до {h} нарешті відпустить — ось тоді й виходити",
      en: "it eases off by {h}, and that is when to head out",
    },
  },
  {
    id: "caveat_uv_peak",
    role: "caveat",
    topic: "sun",
    needsLoser: ["uv_peak"],
    text: {
      ru: "а солнце злее всего к {h}, кепка не помешает",
      uk: "а сонце найзліше близько {h}, кашкет не завадить",
      en: "and the sun is at its worst around {h}, a hat helps",
    },
  },
  {
    id: "advice_windows_after",
    role: "caveat",
    topic: "home",
    needsLoser: ["airing_window"],
    text: {
      ru: "окна открывать после {h} — раньше ветра всё равно не будет",
      uk: "вікна відчиняти після {h} — раніше вітру все одно не буде",
      en: "windows go open after {h}, there is simply no breeze before that",
    },
  },
  {
    id: "advice_rain_window",
    role: "caveat",
    topic: "time",
    needsLoser: ["rain_window"],
    text: {
      ru: "но с {h} до {h2} будет просвет — вот тогда и по делам",
      uk: "але з {h} до {h2} буде просвіток — ось тоді й у справах",
      en: "but from {h} to {h2} there is a gap, and that is the moment for errands",
    },
  },
  {
    id: "advice_before_rain",
    role: "caveat",
    topic: "time",
    needsLoser: ["rain_starts"],
    text: {
      ru: "и всё уличное лучше успеть до {h}, потом зарядит надолго",
      uk: "і все вуличне краще встигнути до {h}, потім зарядить надовго",
      en: "and anything outdoors should happen before {h}, after that it settles in",
    },
  },
  {
    id: "advice_after_rain",
    role: "caveat",
    topic: "time",
    needsLoser: ["rain_ends"],
    text: {
      ru: "после {h} перестанет, тогда и выходить",
      uk: "після {h} перестане, тоді й виходити",
      en: "it stops after {h}, and that is the time to head out",
    },
  },
  {
    id: "advice_errands_after_peak",
    role: "caveat",
    topic: "time",
    needsLoser: ["heat_peak"],
    text: {
      ru: "а дела лучше на утро или после {h}, в самый пик толку от них мало",
      uk: "а справи краще на ранок або після {h}, у самий пік користі з них мало",
      en: "and errands belong to the morning or after {h}, the peak is wasted time",
    },
  },
  {
    id: "loser_stay_dry",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["wet", "downpour"],
    needsLoser: ["heavy_rain"],
    text: {
      ru: "Льёт всерьёз, планы на улицу отменяются",
      uk: "Ллє всерйоз, плани надвір скасовуються",
      en: "It is pouring, outdoor plans are off",
    },
  },
  {
    id: "loser_indoor_day",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["wet", "slush", "downpour", "ice"],
    text: {
      ru: "День домашний: отложенные дела как раз кстати",
      uk: "День домашній: відкладені справи саме до речі",
      en: "A day for indoor things you have been putting off",
    },
  },
  {
    id: "loser_umbrella",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["wet", "downpour"],
    text: {
      ru: "Без зонта не выходить — промокнет всё",
      uk: "Без парасольки не виходити — промокне все",
      en: "No stepping out without an umbrella, everything gets soaked",
    },
  },
  {
    id: "loser_laundry_in",
    role: "extraLoser",
    topic: "home",
    needsLoser: ["rain_starts"],
    text: {
      ru: "бельё с балкона лучше снять",
      uk: "білизну з балкона краще зняти",
      en: "the laundry is better taken off the balcony",
    },
  },
  {
    id: "loser_fan_at_night",
    role: "extraLoser",
    topic: "home",
    needsLoser: ["tropical_night"],
    text: {
      ru: "и на ночь без вентилятора не обойтись",
      uk: "і на ніч без вентилятора не обійтися",
      en: "and the night needs a fan",
    },
  },
  {
    id: "loser_cream",
    role: "extraLoser",
    topic: "body",
    needsLoser: ["uv_peak"],
    text: {
      ru: "крем и головной убор обязательны",
      uk: "крем і головний убір обовʼязкові",
      en: "sunscreen and a hat are not optional",
    },
  },
  {
    id: "loser_water",
    role: "extraLoser",
    topic: "body",
    needsLoser: ["dry_heat"],
    text: {
      ru: "воду с собой брать обязательно",
      uk: "воду з собою брати обовʼязково",
      en: "carry water with you",
    },
  },
  {
    id: "loser_layers",
    role: "extraLoser",
    topic: "body",
    needsLoser: ["wide_range"],
    text: {
      ru: "одеваться слоями: к вечеру заметно упадёт",
      uk: "вдягатися шарами: надвечір помітно впаде",
      en: "dress in layers, the evening drops sharply",
    },
  },
  {
    id: "loser_flowers_in",
    role: "extraLoser",
    topic: "home",
    needsLoser: ["first_frost_risk"],
    text: {
      ru: "цветы с балкона пора заносить",
      uk: "квіти з балкона час заносити",
      en: "the balcony plants should come inside",
    },
  },
  {
    id: "loser_ice_shoes",
    role: "extraLoser",
    topic: "body",
    needsLoser: ["black_ice"],
    text: {
      ru: "под ногами будет каток, обувь по погоде",
      uk: "під ногами буде ковзанка, взуття за погодою",
      en: "the pavement will be ice, pick your shoes",
    },
  },
  {
    id: "loser_stay_home_blizzard",
    role: "adviceLoser",
    topic: "adviceLoser",
    needsLoser: ["blizzard"],
    text: {
      ru: "За руль сегодня лучше не садиться, дорогу переметёт",
      uk: "За кермо сьогодні краще не сідати, дорогу перемете",
      en: "Better not to drive, the road will drift over",
    },
  },
  {
    id: "loser_fog_lights",
    role: "adviceLoser",
    topic: "adviceLoser",
    needsLoser: ["morning_fog"],
    text: {
      ru: "За рулём — фары и запас времени",
      uk: "За кермом — фари й запас часу",
      en: "Fog lights on and leave extra time",
    },
  },
  {
    id: "loser_fickle",
    role: "adviceLoser",
    topic: "adviceLoser",
    needsLoser: ["fickle_day"],
    text: {
      ru: "Погода будет скакать весь день, зонт пусть лежит в сумке",
      uk: "Погода стрибатиме цілий день, парасолька хай лежить у сумці",
      en: "The weather will swing all day, keep the umbrella in the bag",
    },
  },
  {
    id: "winner_laundry",
    role: "adviceWinner",
    topic: "adviceWinner",
    winnerModes: ["warm", "beach", "brisk"],
    needsWinner: ["windy"],
    text: {
      ru: "бельё высохнет за час",
      uk: "білизна висохне за годину",
      en: "laundry dries in an hour",
    },
  },
  {
    id: "winner_windows_open",
    role: "adviceWinner",
    topic: "adviceWinner",
    seasons: ["warming", "summer", "cooling"],
    winnerModes: ["warm", "brisk", "crisp", "overcast"],
    text: {
      ru: "окна настежь и проветрить",
      uk: "вікна навстіж і провітрити",
      en: "windows wide open",
    },
  },
  {
    id: "winner_errands",
    role: "adviceWinner",
    topic: "adviceWinner",
    winnerModes: ["brisk", "chilly", "crisp", "overcast"],
    text: {
      ru: "все дела сегодня даются легко",
      uk: "усі справи сьогодні даються легко",
      en: "errands go easy today",
    },
  },
  {
    id: "winner_water",
    role: "adviceWinner",
    topic: "adviceWinner",
    winnerModes: ["beach"],
    text: {
      ru: "и день целиком у воды",
      uk: "і день цілком біля води",
      en: "and the whole day belongs to the water",
    },
  },
  {
    id: "same_alike",
    role: "same",
    topic: "same",
    text: {
      ru: "{a} и {b} сегодня почти не отличаются",
      uk: "{a} і {b} сьогодні майже не відрізняються",
      en: "{a} and {b} are nearly the same today",
    },
  },
  {
    id: "same_numbers",
    role: "same",
    topic: "same",
    text: {
      ru: "И там и там одно и то же: {ta} и {tb}",
      uk: "І там і там одне й те саме: {ta} і {tb}",
      en: "The same on both sides: {ta} and {tb}",
    },
  },
  {
    id: "same_time_clock",
    role: "sameTime",
    topic: "time",
    needsPair: ["time_gap"],
    text: {
      ru: "разве что {a} — {la}, а {b} — уже {lb}",
      uk: "хіба що {a} — {la}, а {b} — уже {lb}",
      en: "except {a} is at {la} and {b} is already at {lb}",
    },
  },
  {
    id: "same_time_evening",
    role: "sameTime",
    topic: "time",
    needsPair: ["time_gap"],
    text: {
      ru: "только время разное: {la} против {lb}",
      uk: "тільки час різний: {la} проти {lb}",
      en: "only the clock differs: {la} against {lb}",
    },
  },
  {
    id: "same_converging",
    role: "sameTime",
    topic: "same",
    needsPair: ["diverging"],
    text: {
      ru: "но завтра разойдутся",
      uk: "але завтра розійдуться",
      en: "but tomorrow they part ways",
    },
  },
  {
    id: "same_advice_out",
    role: "sameAdvice",
    topic: "adviceWinner",
    winnerModes: ["warm", "brisk", "beach", "crisp"],
    text: {
      ru: "обоим на улицу",
      uk: "обом надвір",
      en: "both of you should be outside",
    },
  },
  {
    id: "same_advice_in",
    role: "sameAdvice",
    topic: "adviceLoser",
    winnerModes: ["wet", "slush", "scorch", "frost", "downpour", "ice"],
    text: {
      ru: "обоим сегодня дома",
      uk: "обом сьогодні вдома",
      en: "both of you are staying in",
    },
  },
  {
    id: "advice_calm_evening",
    role: "caveat",
    topic: "wind",
    needsLoser: ["calm_evening"],
    text: {
      ru: "зато к {h} стихнет и станет наконец тихо",
      uk: "зате до {h} вщухне і стане нарешті тихо",
      en: "though by {h} it settles and finally goes quiet",
    },
  },
  {
    id: "loser_airing",
    role: "extraLoser",
    topic: "home",
    needsLoser: ["airing_window"],
    text: {
      ru: "проветрить получится с {h} до {h2}, не раньше",
      uk: "провітрити вийде з {h} до {h2}, не раніше",
      en: "airing the place out works from {h} to {h2}, not before",
    },
  },

  // Мороз у проигравшей стороны
  {
    id: "loser_frost_layers",
    role: "adviceLoser",
    topic: "adviceLoser",
    seasons: ["winter"],
    loserModes: ["frost"],
    text: {
      ru: "Одеваться в три слоя и гулять недолго, иначе холод доберётся до костей",
      uk: "Вдягатися в три шари і гуляти недовго, інакше холод дістанеться до кісток",
      en: "Three layers and a short walk, or the cold gets into your bones",
    },
  },
  {
    id: "loser_frost_short_trips",
    role: "adviceLoser",
    topic: "adviceLoser",
    seasons: ["winter"],
    loserModes: ["frost"],
    text: {
      ru: "Час на таком морозе выматывает сильнее трёх часов летом, так что выходить короткими вылазками",
      uk: "Година на такому морозі виснажує дужче за три години влітку, тож виходити короткими вилазками",
      en: "An hour in this cold drains you more than three in summer, so keep the trips short",
    },
  },
  {
    id: "loser_frost_home",
    role: "adviceLoser",
    topic: "adviceLoser",
    seasons: ["winter"],
    loserModes: ["frost"],
    text: {
      ru: "День домашний: на таком морозе улица не радует даже собачников",
      uk: "День домашній: на такому морозі вулиця не тішить навіть собачників",
      en: "A day for indoors, this cold pleases no one, not even dog owners",
    },
  },
  {
    id: "loser_frost_offseason",
    role: "adviceLoser",
    topic: "adviceLoser",
    seasons: ["warming", "cooling"],
    loserModes: ["frost"],
    text: {
      ru: "Мороз не по сезону, и лёгкая куртка сегодня подведёт",
      uk: "Мороз не за сезоном, і легка куртка сьогодні підведе",
      en: "Frost out of season, and a light jacket will let you down today",
    },
  },

  {
    id: "loser_frost_wrong_season",
    role: "adviceLoser",
    topic: "adviceLoser",
    seasons: ["summer"],
    loserModes: ["frost"],
    text: {
      ru: "Минус в разгар сезона — редкость, и запасённая на лето одежда сегодня не спасёт",
      uk: "Мінус у розпал сезону — рідкість, і припасений на літо одяг сьогодні не врятує",
      en: "Below zero in high season is rare, and the summer wardrobe will not save you today",
    },
  },

  // Снегопад у проигравшей стороны
  {
    id: "loser_snow_wrong_season",
    role: "adviceLoser",
    topic: "adviceLoser",
    seasons: ["summer"],
    loserModes: ["snow"],
    text: {
      ru: "Снег в такую пору ложится ненадолго, но дороги успеет развезти",
      uk: "Сніг у таку пору лягає ненадовго, але дороги встигне розвезти",
      en: "Snow at this time of year does not last, but it will still ruin the roads",
    },
  },
  {
    id: "loser_snow_boots",
    role: "adviceLoser",
    topic: "adviceLoser",
    seasons: ["winter", "cooling"],
    loserModes: ["snow"],
    text: {
      ru: "Гулять под снегом можно, только обувь должна быть непромокаемой",
      uk: "Гуляти під снігом можна, тільки взуття має бути непромокальним",
      en: "A walk in the snow works, only the shoes have to be waterproof",
    },
  },
  {
    id: "loser_snow_road",
    role: "adviceLoser",
    topic: "adviceLoser",
    seasons: ["winter"],
    loserModes: ["snow"],
    text: {
      ru: "Выезжать заранее: снег на дороге съест весь запас времени",
      uk: "Виїжджати завчасно: сніг на дорозі зʼїсть увесь запас часу",
      en: "Leave early, snow on the road eats every spare minute",
    },
  },
  {
    id: "loser_snow_offseason",
    role: "adviceLoser",
    topic: "adviceLoser",
    seasons: ["warming"],
    loserModes: ["snow"],
    text: {
      ru: "Снег в это время долго не лежит, но пока идёт — под ногами мокро",
      uk: "Сніг у цю пору довго не лежить, але поки йде — під ногами мокро",
      en: "Snow this late does not settle, but while it falls the ground is wet",
    },
  },

  // Прохлада у проигравшей стороны
  {
    id: "loser_chilly_move",
    role: "adviceLoser",
    topic: "adviceLoser",
    seasons: ["winter"],
    loserModes: ["chilly"],
    text: {
      ru: "Холодно, но терпимо: в движении согреешься, стоять на месте не выйдет",
      uk: "Холодно, але терпимо: у русі зігрієшся, стояти на місці не вийде",
      en: "Cold but bearable: keep moving and you warm up, standing still you will not",
    },
  },
  {
    id: "loser_chilly_spring",
    role: "adviceLoser",
    topic: "adviceLoser",
    seasons: ["warming"],
    loserModes: ["chilly"],
    text: {
      ru: "Весна ещё не разошлась, и куртка сегодня нужна плотнее, чем хочется",
      uk: "Весна ще не розійшлася, і куртка сьогодні потрібна щільніша, ніж хочеться",
      en: "Spring has not settled in yet, and the jacket needs to be heavier than you would like",
    },
  },
  {
    id: "loser_chilly_autumn",
    role: "adviceLoser",
    topic: "adviceLoser",
    seasons: ["cooling"],
    loserModes: ["chilly"],
    text: {
      ru: "Осень уже забирает тепло, и без шарфа к вечеру продует",
      uk: "Осінь уже забирає тепло, і без шарфа надвечір продує",
      en: "Autumn is taking the warmth back, and without a scarf the evening gets through",
    },
  },
  {
    id: "loser_chilly_summer",
    role: "adviceLoser",
    topic: "adviceLoser",
    seasons: ["summer"],
    loserModes: ["chilly"],
    text: {
      ru: "Для лета зябко, и в одной футболке гулять не получится",
      uk: "Як на літо, зимно, і в самій футболці гуляти не вийде",
      en: "Chilly for summer, and a t-shirt alone will not carry the day",
    },
  },

  // Слякоть у проигравшей стороны
  {
    id: "loser_slush_mud",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["slush"],
    text: {
      ru: "Под ногами каша, и любая прогулка кончится мокрыми ногами",
      uk: "Під ногами каша, і будь-яка прогулянка скінчиться мокрими ногами",
      en: "It is slush underfoot, and any walk ends with wet feet",
    },
  },
  {
    id: "loser_slush_wait",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["slush"],
    text: {
      ru: "Такое лучше пересидеть: ни снег, ни дождь, а мокро от всего сразу",
      uk: "Таке краще пересидіти: ні сніг, ні дощ, а мокро від усього одразу",
      en: "Better to sit this one out: neither snow nor rain, and wet from both",
    },
  },

  // Дождь у проигравшей стороны, по сезонам
  {
    id: "loser_wet_autumn",
    role: "adviceLoser",
    topic: "adviceLoser",
    seasons: ["cooling"],
    loserModes: ["wet", "drizzle"],
    text: {
      ru: "Осенний дождь зарядил надолго, и просвета сегодня можно не ждать",
      uk: "Осінній дощ зарядив надовго, і просвітку сьогодні можна не чекати",
      en: "This autumn rain has settled in, and there will be no break today",
    },
  },
  {
    id: "loser_wet_summer",
    role: "adviceLoser",
    topic: "adviceLoser",
    seasons: ["summer"],
    loserModes: ["wet", "downpour"],
    text: {
      ru: "Летний дождь пройдёт быстро, так что переждать под крышей проще, чем мокнуть",
      uk: "Літній дощ пройде швидко, тож перечекати під дахом простіше, ніж мокнути",
      en: "Summer rain passes quickly, so waiting under a roof beats getting soaked",
    },
  },
  {
    id: "loser_wet_spring",
    role: "adviceLoser",
    topic: "adviceLoser",
    seasons: ["warming"],
    loserModes: ["wet", "drizzle"],
    text: {
      ru: "Дождь тёплый, и с зонтом гулять даже приятно",
      uk: "Дощ теплий, і з парасолькою гуляти навіть приємно",
      en: "The rain is warm, and with an umbrella the walk is even pleasant",
    },
  },

  // Проигрыш мягкий: день неплох и здесь
  {
    id: "loser_soft_fine",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["warm", "brisk", "crisp"],
    text: {
      ru: "Жаловаться особо не на что — день и здесь хорош для улицы",
      uk: "Скаржитися особливо нема на що — день і тут добрий для вулиці",
      en: "Not much to complain about, the day works for being outside here too",
    },
  },
  {
    id: "loser_soft_one_layer",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["brisk", "chilly", "crisp", "overcast"],
    text: {
      ru: "Гулять всё равно стоит, просто одеться на слой теплее",
      uk: "Гуляти все одно варто, просто вдягтися на шар тепліше",
      en: "Still worth a walk, just one layer warmer",
    },
  },

  // Выигравшая сторона в плохих режимах
  {
    id: "winner_frost_dry",
    role: "adviceWinner",
    topic: "adviceWinner",
    winnerModes: ["frost"],
    text: {
      ru: "мороз сухой и под ногами твёрдо, гулять по такому даже приятно",
      uk: "мороз сухий і під ногами твердо, гуляти по такому навіть приємно",
      en: "the frost is dry and the ground is firm, which makes for a good walk",
    },
  },
  {
    id: "winner_frost_clear",
    role: "adviceWinner",
    topic: "adviceWinner",
    winnerModes: ["frost"],
    text: {
      ru: "зато воздух прозрачный и видно далеко",
      uk: "зате повітря прозоре й видно далеко",
      en: "the air is clear and you can see for miles",
    },
  },
  {
    id: "winner_snow_sled",
    role: "adviceWinner",
    topic: "adviceWinner",
    seasons: ["winter"],
    winnerModes: ["snow"],
    text: {
      ru: "снег лежит чистый, и это лучший повод достать санки",
      uk: "сніг лежить чистий, і це найкращий привід дістати санчата",
      en: "the snow lies clean, the best excuse to dig out a sled",
    },
  },
  {
    id: "winner_snow_real_winter",
    role: "adviceWinner",
    topic: "adviceWinner",
    winnerModes: ["snow"],
    text: {
      ru: "зато за окном настоящая зима, а не серая слякоть",
      uk: "зате за вікном справжня зима, а не сіра сльота",
      en: "at least it is a real winter out there, not grey slush",
    },
  },
  {
    id: "winner_wet_umbrella",
    role: "adviceWinner",
    topic: "adviceWinner",
    winnerModes: ["wet", "drizzle"],
    text: {
      ru: "дождь тёплый и недолгий, зонта хватит на весь день",
      uk: "дощ теплий і недовгий, парасольки вистачить на весь день",
      en: "the rain is warm and brief, an umbrella covers the day",
    },
  },
  {
    id: "winner_slush_boots",
    role: "adviceWinner",
    topic: "adviceWinner",
    winnerModes: ["slush"],
    text: {
      ru: "хотя бы не мороз, и в сапогах день пройдёт нормально",
      uk: "принаймні не мороз, і в чоботях день мине нормально",
      en: "at least it is not freezing, and boots get you through the day",
    },
  },
  {
    id: "winner_scorch_evening",
    role: "adviceWinner",
    topic: "adviceWinner",
    winnerModes: ["scorch"],
    text: {
      ru: "жарко, но сухо, и к вечеру станет хорошо",
      uk: "спекотно, але сухо, і надвечір стане добре",
      en: "hot but dry, and the evening turns pleasant",
    },
  },
  {
    id: "winner_chilly_clear",
    role: "adviceWinner",
    topic: "adviceWinner",
    winnerModes: ["chilly", "crisp"],
    text: {
      ru: "прохладно, зато сухо и ясно — для дел погода лучше не бывает",
      uk: "прохолодно, зате сухо і ясно — для справ погода краща не буває",
      en: "cool but dry and clear, and errands do not get easier than that",
    },
  },

  // Выигравшая сторона: свежо, по сезонам
  {
    id: "winner_brisk_winter",
    role: "adviceWinner",
    topic: "adviceWinner",
    seasons: ["winter"],
    winnerModes: ["brisk", "crisp"],
    text: {
      ru: "для января это подарок, и грех не выйти",
      uk: "як на січень це подарунок, і гріх не вийти",
      en: "for January this is a gift, and staying in would be a waste",
    },
  },
  {
    id: "winner_brisk_spring",
    role: "adviceWinner",
    topic: "adviceWinner",
    seasons: ["warming"],
    winnerModes: ["brisk", "crisp"],
    text: {
      ru: "весна наконец разошлась, и в парке уже сухо",
      uk: "весна нарешті розійшлася, і в парку вже сухо",
      en: "spring has finally arrived and the park is dry",
    },
  },
  {
    id: "winner_brisk_autumn",
    role: "adviceWinner",
    topic: "adviceWinner",
    seasons: ["cooling"],
    winnerModes: ["brisk", "crisp"],
    text: {
      ru: "осень мягкая, и гулять по листьям — самое то",
      uk: "осінь мʼяка, і гуляти по листю — саме те",
      en: "a mild autumn, and walking through the leaves is exactly right",
    },
  },
  {
    id: "winner_brisk_summer",
    role: "adviceWinner",
    topic: "adviceWinner",
    seasons: ["summer"],
    winnerModes: ["brisk", "crisp"],
    text: {
      ru: "для лета свежо, и как раз поэтому гуляется легко",
      uk: "як на літо свіжо, і саме тому гуляється легко",
      en: "fresh for summer, which is exactly why walking comes easy",
    },
  },

  // Выигравшая сторона: тепло, по сезонам
  {
    id: "winner_warm_winter",
    role: "adviceWinner",
    topic: "adviceWinner",
    seasons: ["winter"],
    winnerModes: ["warm"],
    text: {
      ru: "такое тепло зимой на дороге не валяется, и сидеть дома жалко",
      uk: "таке тепло взимку на дорозі не валяється, і сидіти вдома шкода",
      en: "warmth like this in winter is rare, and staying in would be a shame",
    },
  },
  {
    id: "winner_warm_spring",
    role: "adviceWinner",
    topic: "adviceWinner",
    seasons: ["warming"],
    winnerModes: ["warm"],
    text: {
      ru: "тепло пришло рано, и день просится за город",
      uk: "тепло прийшло рано, і день проситься за місто",
      en: "the warmth came early, and the day calls for getting out of town",
    },
  },
  {
    id: "winner_warm_autumn",
    role: "adviceWinner",
    topic: "adviceWinner",
    seasons: ["cooling"],
    winnerModes: ["warm"],
    text: {
      ru: "бабье лето долго не держится, и выбраться стоит сегодня",
      uk: "бабине літо довго не тримається, і вибратися варто сьогодні",
      en: "an Indian summer does not last, so today is the day to get out",
    },
  },
  {
    id: "winner_warm_summer",
    role: "adviceWinner",
    topic: "adviceWinner",
    seasons: ["summer"],
    winnerModes: ["warm"],
    text: {
      ru: "тепло без пекла — редкий летний день, и он весь для улицы",
      uk: "тепло без спеки — рідкісний літній день, і він увесь для вулиці",
      en: "warm without the burn, a rare summer day and all of it belongs outside",
    },
  },
  {
    id: "night_gap_phase",
    role: "nightGap",
    topic: "night",
    text: {
      ru: "{b} посреди дня, {a} уже в ночи",
      uk: "{b} посеред дня, {a} вже в ночі",
      en: "{b} is in the middle of the day, {a} is already in the night",
    },
  },
  {
    id: "night_gap_clock",
    role: "nightGap",
    topic: "night",
    text: {
      ru: "{b} показывает {lb}, {a} — {la}",
      uk: "{b} показує {lb}, {a} — {la}",
      en: "{b} reads {lb}, {a} reads {la}",
    },
  },
  {
    id: "night_gap_dark",
    role: "nightGap",
    topic: "night",
    text: {
      ru: "{b} на свету, {a} в темноте",
      uk: "{b} на світлі, {a} у темряві",
      en: "{b} is in daylight, {a} is in the dark",
    },
  },
  {
    id: "night_gap_sleep",
    role: "nightGap",
    topic: "night",
    text: {
      ru: "{b} проживает день, {a} досыпает ночь",
      uk: "{b} проживає день, {a} досипає ніч",
      en: "{b} is living the day, {a} is sleeping the night through",
    },
  },
  {
    id: "night_frame_min",
    role: "nightFrame",
    topic: "temp",
    text: {
      ru: "к утру опустится до {tna}",
      uk: "під ранок опуститься до {tna}",
      en: "by morning it drops to {tna}",
    },
  },
  {
    id: "night_frame_snow",
    role: "nightFrame",
    topic: "precip",
    needsLoser: ["snowfall"],
    text: {
      ru: "снег идёт всю ночь",
      uk: "сніг іде всю ніч",
      en: "snow falls all night",
    },
  },
  {
    id: "night_frame_rain_starts",
    role: "nightFrame",
    topic: "rain",
    needsLoser: ["rain_starts"],
    text: {
      ru: "дождь начнётся в {h}",
      uk: "дощ почнеться о {h}",
      en: "rain starts at {h}",
    },
  },
  {
    id: "night_frame_rain_ends",
    role: "nightFrame",
    topic: "rain",
    needsLoser: ["rain_ends"],
    text: {
      ru: "дождь кончится к {h}",
      uk: "дощ скінчиться до {h}",
      en: "rain ends by {h}",
    },
  },
  {
    id: "night_frame_frost",
    role: "nightFrame",
    topic: "frost",
    needsLoser: ["night_frost"],
    text: {
      ru: "к утру заморозок",
      uk: "під ранок приморозок",
      en: "frost comes by morning",
    },
  },
  {
    id: "night_frame_clears",
    role: "nightFrame",
    topic: "sky",
    needsLoser: ["clears_up"],
    text: {
      ru: "к {h} развиднеется",
      uk: "до {h} розгодиниться",
      en: "it clears up by {h}",
    },
  },
  {
    id: "night_frame_wind_calms",
    role: "nightFrame",
    topic: "wind",
    needsLoser: ["wind_calms"],
    text: {
      ru: "ветер стихнет к {h}",
      uk: "вітер стихне до {h}",
      en: "the wind drops by {h}",
    },
  },
  {
    id: "night_frame_tropical",
    role: "nightFrame",
    topic: "temp",
    needsLoser: ["tropical_night"],
    text: {
      ru: "духота не отпускает и ночью",
      uk: "задуха не відпускає й уночі",
      en: "the mugginess holds through the night",
    },
  },
  {
    id: "night_dawn_time",
    role: "nightDawn",
    topic: "dawn",
    text: {
      ru: "рассвет в {sa}",
      uk: "світанок о {sa}",
      en: "sunrise is at {sa}",
    },
  },
  {
    id: "night_dawn_light",
    role: "nightDawn",
    topic: "dawn",
    text: {
      ru: "светло станет к {sa}",
      uk: "світло стане до {sa}",
      en: "daylight comes by {sa}",
    },
  },
  {
    id: "night_dawn_sun",
    role: "nightDawn",
    topic: "dawn",
    text: {
      ru: "солнце встаёт в {sa}",
      uk: "сонце сходить о {sa}",
      en: "the sun rises at {sa}",
    },
  },
  {
    id: "night_turn_meanwhile",
    role: "nightTurn",
    topic: "turn",
    text: {
      ru: "{b} тем временем при {tb}",
      uk: "{b} тим часом при {tb}",
      en: "{b} meanwhile has {tb}",
    },
  },
  {
    id: "night_turn_other_side",
    role: "nightTurn",
    topic: "turn",
    text: {
      ru: "{b} живёт на другой стороне суток",
      uk: "{b} живе на іншому боці доби",
      en: "{b} lives on the other side of the clock",
    },
  },
  {
    id: "night_turn_awake",
    role: "nightTurn",
    topic: "turn",
    text: {
      ru: "{b} не спит и видит {tb}",
      uk: "{b} не спить і бачить {tb}",
      en: "{b} is awake at {tb}",
    },
  },
  {
    id: "night_tomorrow_wet",
    role: "nightTomorrow",
    topic: "tomorrow",
    tomorrowModes: ["wet"],
    text: {
      ru: "завтра дождь",
      uk: "завтра дощ",
      en: "tomorrow brings rain",
    },
  },
  {
    id: "night_tomorrow_wet_day",
    role: "nightTomorrow",
    topic: "tomorrow",
    tomorrowModes: ["wet"],
    text: {
      ru: "день впереди дождливый, до {txa}",
      uk: "день попереду дощовий, до {txa}",
      en: "the day ahead is rainy, up to {txa}",
    },
  },
  {
    id: "night_tomorrow_snow",
    role: "nightTomorrow",
    topic: "tomorrow",
    tomorrowModes: ["snow"],
    text: {
      ru: "завтра снег",
      uk: "завтра сніг",
      en: "tomorrow brings snow",
    },
  },
  {
    id: "night_tomorrow_slush",
    role: "nightTomorrow",
    topic: "tomorrow",
    tomorrowModes: ["slush"],
    text: {
      ru: "завтра всё раскиснет",
      uk: "завтра все розкисне",
      en: "tomorrow turns to slush",
    },
  },
  {
    id: "night_tomorrow_frost",
    role: "nightTomorrow",
    topic: "tomorrow",
    tomorrowModes: ["frost"],
    text: {
      ru: "завтра мороз, до {txa}",
      uk: "завтра мороз, до {txa}",
      en: "tomorrow stays in frost, up to {txa}",
    },
  },
  {
    id: "night_tomorrow_scorch",
    role: "nightTomorrow",
    topic: "tomorrow",
    tomorrowModes: ["scorch"],
    text: {
      ru: "завтра печёт, до {txa}",
      uk: "завтра пече, до {txa}",
      en: "tomorrow bakes, up to {txa}",
    },
  },
  {
    id: "night_tomorrow_warm",
    role: "nightTomorrow",
    topic: "tomorrow",
    tomorrowModes: ["warm", "beach"],
    text: {
      ru: "завтра тепло, до {txa}",
      uk: "завтра тепло, до {txa}",
      en: "tomorrow is warm, up to {txa}",
    },
  },
  {
    id: "night_tomorrow_warm_out",
    role: "nightTomorrow",
    topic: "tomorrow",
    tomorrowModes: ["warm", "beach"],
    text: {
      ru: "днём будет тепло и без куртки",
      uk: "удень буде тепло й без куртки",
      en: "the day is warm enough without a jacket",
    },
  },
  {
    id: "night_tomorrow_cool",
    role: "nightTomorrow",
    topic: "tomorrow",
    tomorrowModes: ["brisk", "chilly"],
    text: {
      ru: "завтра прохладно, до {txa}",
      uk: "завтра прохолодно, до {txa}",
      en: "tomorrow is cool, up to {txa}",
    },
  },
  {
    id: "night_tomorrow_cool_jacket",
    role: "nightTomorrow",
    topic: "tomorrow",
    tomorrowModes: ["brisk", "chilly"],
    text: {
      ru: "день впереди курточный",
      uk: "день попереду курточний",
      en: "the day ahead calls for a jacket",
    },
  },
  {
    id: "autumn_early_dark_burden",
    role: "burden",
    topic: "daylight",
    seasons: ["cooling"],
    needsLoser: ["early_dark"],
    text: {
      ru: "и темнеет уже в {h}",
      uk: "і темніє вже о {h}",
      en: "and it gets dark as early as {h}",
    },
  },
  {
    id: "autumn_early_dark_advice",
    role: "adviceLoser",
    topic: "daylight",
    seasons: ["cooling"],
    needsLoser: ["early_dark"],
    text: {
      ru: "выходить до {h}, дальше только фонари",
      uk: "виходити до {h}, далі лише ліхтарі",
      en: "get out before {h}, after that it is streetlights",
    },
  },
  {
    id: "autumn_early_dark_winner",
    role: "adviceWinner",
    topic: "daylight",
    seasons: ["cooling"],
    needsWinner: ["early_dark"],
    text: {
      ru: "гулять до {h}, свет кончается рано",
      uk: "гуляти до {h}, світло закінчується рано",
      en: "walk before {h}, the light runs out early",
    },
  },
  {
    id: "autumn_short_day_burden",
    role: "burden",
    topic: "daylight",
    seasons: ["cooling"],
    needsLoser: ["short_day"],
    text: {
      ru: "и светлого времени всего ничего",
      uk: "і світлого часу зовсім обмаль",
      en: "and there is barely any daylight",
    },
  },
  {
    id: "autumn_short_day_advice",
    role: "adviceLoser",
    topic: "daylight",
    seasons: ["cooling"],
    needsLoser: ["short_day"],
    text: {
      ru: "уличные дела делать сразу, день короткий",
      uk: "вуличні справи робити одразу, день короткий",
      en: "do the outdoor things first, the day is short",
    },
  },
  {
    id: "autumn_short_day_winner",
    role: "adviceWinner",
    topic: "daylight",
    seasons: ["cooling"],
    needsWinner: ["short_day"],
    text: {
      ru: "выходить сразу: день короткий, второго окна не будет",
      uk: "виходити одразу: день короткий, другого вікна не буде",
      en: "go out now: the day is short and there is no second window",
    },
  },
  {
    id: "autumn_dark_soon_extra",
    role: "extraLoser",
    topic: "daylight",
    seasons: ["cooling"],
    needsLoser: ["dark_soon"],
    text: {
      ru: "стемнеет уже в {h}",
      uk: "стемніє вже о {h}",
      en: "darkness comes at {h}",
    },
  },
  {
    id: "autumn_dark_soon_advice",
    role: "adviceLoser",
    topic: "daylight",
    seasons: ["cooling"],
    needsLoser: ["dark_soon"],
    text: {
      ru: "до {h} ещё можно успеть, дальше смысла нет",
      uk: "до {h} ще можна встигнути, далі сенсу немає",
      en: "before {h} there is still time, after that there is no point",
    },
  },
  {
    id: "autumn_dark_soon_winner",
    role: "adviceWinner",
    topic: "daylight",
    seasons: ["cooling"],
    needsWinner: ["dark_soon"],
    text: {
      ru: "успеть до {h}, потом свет уйдёт",
      uk: "встигнути до {h}, потім світло піде",
      en: "be out before {h}, the light goes after that",
    },
  },
  {
    id: "autumn_long_rain_culprit",
    role: "culprit",
    topic: "rain",
    seasons: ["cooling"],
    needsLoser: ["long_rain"],
    text: {
      ru: "дождь заряжен на весь день",
      uk: "дощ зарядив на весь день",
      en: "the rain is set in for the whole day",
    },
  },
  {
    id: "autumn_long_rain_advice",
    role: "adviceLoser",
    topic: "rain",
    seasons: ["cooling"],
    needsLoser: ["long_rain"],
    text: {
      ru: "пережидать нечего, такой дождь до вечера",
      uk: "перечікувати нема чого, такий дощ до вечора",
      en: "there is nothing to wait out, this rain holds till evening",
    },
  },
  {
    id: "autumn_long_rain_burden",
    role: "burden",
    topic: "rain",
    seasons: ["cooling"],
    needsLoser: ["long_rain"],
    text: {
      ru: "и просвета не обещают",
      uk: "і просвітку не обіцяють",
      en: "and no break is promised",
    },
  },
  {
    id: "autumn_sun_break_caveat",
    role: "caveat",
    topic: "sky",
    seasons: ["cooling"],
    needsLoser: ["sun_break"],
    text: {
      ru: "правда, с {h} до {h2} проглянет солнце",
      uk: "правда, з {h} до {h2} визирне сонце",
      en: "though the sun breaks through from {h} to {h2}",
    },
  },
  {
    id: "autumn_sun_break_advice",
    role: "adviceLoser",
    topic: "sky",
    seasons: ["cooling"],
    needsLoser: ["sun_break"],
    text: {
      ru: "с {h} до {h2} просвет — вот тогда и выходить",
      uk: "з {h} до {h2} просвіток — ось тоді й виходити",
      en: "from {h} to {h2} there is a break — that is the moment to go",
    },
  },
  {
    id: "autumn_sun_break_winner",
    role: "adviceWinner",
    topic: "sky",
    seasons: ["cooling"],
    needsWinner: ["sun_break"],
    text: {
      ru: "с {h} до {h2} солнце, и другого такого часа не будет",
      uk: "з {h} до {h2} сонце, і другої такої години не буде",
      en: "sun from {h} to {h2}, and there will be no other hour like it",
    },
  },
  {
    id: "autumn_indian_summer_advice",
    role: "adviceWinner",
    topic: "season",
    seasons: ["cooling"],
    needsWinner: ["indian_summer"],
    text: {
      ru: "ловить надо сегодня: бабье лето в октябре не повторится",
      uk: "ловити треба сьогодні: бабине літо в жовтні не повториться",
      en: "take it today: the indian summer will not come back in October",
    },
  },
  {
    id: "autumn_indian_summer_out",
    role: "adviceWinner",
    topic: "season",
    seasons: ["cooling"],
    needsWinner: ["indian_summer"],
    text: {
      ru: "жалко досиживать такой день дома, осенью их считанные единицы",
      uk: "шкода досиджувати такий день удома, восени їх лічені одиниці",
      en: "it is a waste to sit a day like this out indoors, autumn has few of them",
    },
  },
  {
    id: "autumn_feels_colder_culprit",
    role: "culprit",
    topic: "feels",
    seasons: ["cooling"],
    needsLoser: ["feels_colder"],
    text: {
      ru: "на ощупь холоднее, чем показывает градусник",
      uk: "на дотик холодніше, ніж показує градусник",
      en: "it feels colder than the thermometer says",
    },
  },
  {
    id: "autumn_feels_colder_advice",
    role: "adviceLoser",
    topic: "feels",
    seasons: ["cooling"],
    needsLoser: ["feels_colder"],
    text: {
      ru: "одеваться по ощущению, а не по числу",
      uk: "вдягатися за відчуттям, а не за числом",
      en: "dress by the feel, not by the number",
    },
  },
  {
    id: "autumn_feels_colder_burden",
    role: "burden",
    topic: "feels",
    seasons: ["cooling"],
    needsLoser: ["feels_colder"],
    text: {
      ru: "и ветер добавляет холода сверху",
      uk: "і вітер додає холоду згори",
      en: "and the wind adds cold on top",
    },
  },
  {
    id: "autumn_rain_since_culprit",
    role: "culprit",
    topic: "rain",
    seasons: ["cooling"],
    needsLoser: ["rain_since"],
    text: {
      ru: "льёт с {h} и не перестаёт",
      uk: "ллє з {h} і не вщухає",
      en: "it has been pouring since {h} without a break",
    },
  },
  {
    id: "autumn_rain_since_burden",
    role: "burden",
    topic: "rain",
    seasons: ["cooling"],
    needsLoser: ["rain_since"],
    text: {
      ru: "и льёт с самого {h}",
      uk: "і ллє з самого {h}",
      en: "and it has poured since {h}",
    },
  },
  {
    id: "autumn_rain_since_advice",
    role: "adviceLoser",
    topic: "rain",
    seasons: ["cooling"],
    needsLoser: ["rain_since"],
    text: {
      ru: "обувь выбирать не по красоте: льёт с {h}",
      uk: "взуття вибирати не за красою: ллє з {h}",
      en: "pick boots over looks: it has poured since {h}",
    },
  },
  {
    id: "autumn_tomorrow_colder_caveat",
    role: "caveat",
    topic: "tomorrow",
    seasons: ["cooling"],
    needsLoser: ["tomorrow_colder"],
    text: {
      ru: "и завтра станет ещё холоднее",
      uk: "і завтра стане ще холодніше",
      en: "and tomorrow turns colder still",
    },
  },
  {
    id: "autumn_tomorrow_colder_extra",
    role: "extraLoser",
    topic: "tomorrow",
    seasons: ["cooling"],
    needsLoser: ["tomorrow_colder"],
    text: {
      ru: "заодно и завтра тянет вниз",
      uk: "заразом і завтра тягне вниз",
      en: "and tomorrow pulls down too",
    },
  },
  {
    id: "autumn_tomorrow_colder_winner",
    role: "adviceWinner",
    topic: "tomorrow",
    seasons: ["cooling"],
    needsWinner: ["tomorrow_colder"],
    text: {
      ru: "сегодня и выходить, завтра будет холоднее",
      uk: "сьогодні й виходити, завтра буде холодніше",
      en: "today is the day to go out, tomorrow is colder",
    },
  },
  {
    id: "autumn_tomorrow_warmer_caveat",
    role: "caveat",
    topic: "tomorrow",
    seasons: ["cooling"],
    needsLoser: ["tomorrow_warmer"],
    text: {
      ru: "зато завтра отпустит",
      uk: "зате завтра відпустить",
      en: "but tomorrow eases off",
    },
  },
  {
    id: "autumn_tomorrow_warmer_advice",
    role: "adviceLoser",
    topic: "tomorrow",
    seasons: ["cooling"],
    needsLoser: ["tomorrow_warmer"],
    text: {
      ru: "уличные дела лучше отложить на завтра, будет теплее",
      uk: "вуличні справи краще відкласти на завтра, буде тепліше",
      en: "leave the outdoor things for tomorrow, it gets warmer",
    },
  },
  {
    id: "autumn_tomorrow_warmer_winner",
    role: "adviceWinner",
    topic: "tomorrow",
    seasons: ["cooling"],
    needsWinner: ["tomorrow_warmer"],
    text: {
      ru: "а завтра будет ещё теплее",
      uk: "а завтра буде ще тепліше",
      en: "and tomorrow is warmer still",
    },
  },
  {
    id: "autumn_tomorrow_rain_caveat",
    role: "caveat",
    topic: "tomorrow",
    seasons: ["cooling"],
    needsLoser: ["tomorrow_rain"],
    text: {
      ru: "правда, завтра придёт дождь",
      uk: "правда, завтра прийде дощ",
      en: "though tomorrow brings rain",
    },
  },
  {
    id: "autumn_tomorrow_rain_extra",
    role: "extraLoser",
    topic: "tomorrow",
    seasons: ["cooling"],
    needsLoser: ["tomorrow_rain"],
    text: {
      ru: "и завтра тоже дождь",
      uk: "і завтра теж дощ",
      en: "and tomorrow is rain as well",
    },
  },
  {
    id: "autumn_tomorrow_rain_winner",
    role: "adviceWinner",
    topic: "tomorrow",
    seasons: ["cooling"],
    needsWinner: ["tomorrow_rain"],
    text: {
      ru: "сухие дела делать сегодня, завтра дождь",
      uk: "сухі справи робити сьогодні, завтра дощ",
      en: "do the dry errands today, tomorrow it rains",
    },
  },
  {
    id: "autumn_tomorrow_clears_caveat",
    role: "caveat",
    topic: "tomorrow",
    seasons: ["cooling"],
    needsLoser: ["tomorrow_clears"],
    text: {
      ru: "зато завтра прояснится",
      uk: "зате завтра прояснішає",
      en: "but tomorrow clears up",
    },
  },
  {
    id: "autumn_tomorrow_clears_advice",
    role: "adviceLoser",
    topic: "tomorrow",
    seasons: ["cooling"],
    needsLoser: ["tomorrow_clears"],
    text: {
      ru: "переждать этот день дома, завтра прояснится",
      uk: "перечекати цей день удома, завтра прояснішає",
      en: "wait this day out indoors, tomorrow clears up",
    },
  },
  {
    id: "autumn_tomorrow_clears_winner",
    role: "adviceWinner",
    topic: "tomorrow",
    seasons: ["cooling"],
    needsWinner: ["tomorrow_clears"],
    text: {
      ru: "завтра ещё и прояснится",
      uk: "завтра ще й прояснішає",
      en: "and tomorrow clears up on top of that",
    },
  },
  {
    id: "turn_other_day",
    role: "turn",
    topic: "turn",
    text: {
      ru: "{b} живёт совсем другой день",
      uk: "{b} живе зовсім інший день",
      en: "{b} is living a different day",
    },
  },
  {
    id: "turn_at",
    role: "turn",
    topic: "turn",
    text: {
      ru: "{b} сегодня при {tb}",
      uk: "{b} сьогодні при {tb}",
      en: "{b} today sits at {tb}",
    },
  },
  {
    id: "turn_sky",
    role: "turn",
    topic: "turn",
    text: {
      ru: "{b} видит другое небо",
      uk: "{b} бачить інше небо",
      en: "{b} sees a different sky",
    },
  },
  {
    id: "turn_side",
    role: "turn",
    topic: "turn",
    text: {
      ru: "{b} на другой стороне разницы",
      uk: "{b} на іншому боці різниці",
      en: "{b} is on the other side of the gap",
    },
  },
  {
    id: "turn_without",
    role: "turn",
    topic: "turn",
    text: {
      ru: "{b} обходится без всего этого",
      uk: "{b} обходиться без усього цього",
      en: "{b} gets none of that",
    },
  },
  {
    id: "turn_no_umbrella",
    role: "turn",
    topic: "turn",
    winnerModes: ["brisk", "warm", "beach", "chilly", "crisp", "overcast", "windy", "fog"],
    text: {
      ru: "{b} обходится без зонта",
      uk: "{b} обходиться без парасольки",
      en: "{b} needs no umbrella",
    },
  },
  {
    id: "turn_last_warmth",
    role: "turn",
    topic: "turn",
    seasons: ["cooling"],
    winnerModes: ["warm", "beach"],
    text: {
      ru: "{b} держит последнее тепло",
      uk: "{b} тримає останнє тепло",
      en: "{b} is holding the last of the warmth",
    },
  },
  {
    id: "numbers_sides",
    role: "numbers",
    topic: "numbers",
    text: {
      ru: "{tw} на одной стороне и {tc} на другой",
      uk: "{tw} на одному боці і {tc} на іншому",
      en: "{tw} on one side and {tc} on the other",
    },
  },
  {
    id: "numbers_plain",
    role: "numbers",
    topic: "numbers",
    text: {
      ru: "по числам {tw} и {tc}",
      uk: "за числами {tw} і {tc}",
      en: "in numbers, {tw} and {tc}",
    },
  },
  {
    id: "numbers_next",
    role: "numbers",
    topic: "numbers",
    text: {
      ru: "{tw} рядом с {tc}",
      uk: "{tw} поряд із {tc}",
      en: "{tw} next to {tc}",
    },
  },
  {
    id: "sign_noticeable",
    role: "sign",
    topic: "sign",
    minGap: 5,
    text: {
      ru: "и разница уже чувствуется",
      uk: "і різниця вже відчувається",
      en: "and the gap is already felt",
    },
  },
  {
    id: "sign_big",
    role: "sign",
    topic: "sign",
    minGap: 10,
    text: {
      ru: "и это очень много",
      uk: "і це дуже багато",
      en: "and that is a lot",
    },
  },
  {
    id: "sign_autumn_real",
    role: "sign",
    topic: "sign",
    seasons: ["cooling"],
    loserModes: ["wet", "slush", "drizzle", "downpour", "fog", "overcast"],
    text: {
      ru: "и это уже настоящая осень",
      uk: "і це вже справжня осінь",
      en: "and this is autumn proper",
    },
  },
  {
    id: "sign_autumn_last",
    role: "sign",
    topic: "sign",
    seasons: ["cooling"],
    winnerModes: ["warm", "beach"],
    text: {
      ru: "и такая разница осенью долго не держится",
      uk: "і така різниця восени довго не тримається",
      en: "and a gap like this does not last long in autumn",
    },
  },
  {
    id: "autumn_windy_culprit",
    role: "culprit",
    topic: "wind",
    seasons: ["cooling"],
    needsLoser: ["windy"],
    text: {
      ru: "разницу делает ветер, а не градусы",
      uk: "різницю робить вітер, а не градуси",
      en: "the wind makes the difference, not the degrees",
    },
  },
  {
    id: "autumn_windy_burden",
    role: "burden",
    topic: "wind",
    seasons: ["cooling"],
    needsLoser: ["windy"],
    text: {
      ru: "и ветер не даёт согреться",
      uk: "і вітер не дає зігрітися",
      en: "and the wind will not let you warm up",
    },
  },
  {
    id: "autumn_range_culprit",
    role: "culprit",
    topic: "temp",
    seasons: ["cooling"],
    needsLoser: ["wide_range"],
    text: {
      ru: "сутки качает от тепла к холоду",
      uk: "добу гойдає від тепла до холоду",
      en: "the day swings from warm to cold",
    },
  },
  {
    id: "autumn_range_burden",
    role: "burden",
    topic: "temp",
    seasons: ["cooling"],
    needsLoser: ["wide_range"],
    text: {
      ru: "и к ночи упадёт ещё ниже",
      uk: "і до ночі впаде ще нижче",
      en: "and it drops further by night",
    },
  },
  {
    id: "autumn_fog_culprit",
    role: "culprit",
    topic: "sky",
    seasons: ["cooling"],
    needsLoser: ["morning_fog"],
    text: {
      ru: "туман съедает и свет, и тепло",
      uk: "туман з'їдає і світло, і тепло",
      en: "the fog eats both the light and the warmth",
    },
  },
  {
    id: "autumn_fog_burden",
    role: "burden",
    topic: "sky",
    seasons: ["cooling"],
    needsLoser: ["morning_fog"],
    text: {
      ru: "и туман до сих пор не разошёлся",
      uk: "і туман досі не розійшовся",
      en: "and the fog has still not lifted",
    },
  },
  {
    id: "autumn_fickle_culprit",
    role: "culprit",
    topic: "sky",
    seasons: ["cooling"],
    needsLoser: ["fickle_day"],
    text: {
      ru: "погода меняется по нескольку раз за день",
      uk: "погода змінюється по кілька разів на день",
      en: "the weather turns over several times a day",
    },
  },
  {
    id: "autumn_fickle_burden",
    role: "burden",
    topic: "sky",
    seasons: ["cooling"],
    needsLoser: ["fickle_day"],
    text: {
      ru: "и на что рассчитывать, непонятно",
      uk: "і на що розраховувати, незрозуміло",
      en: "and there is no telling what to count on",
    },
  },
  {
    id: "autumn_first_frost_culprit",
    role: "culprit",
    topic: "frost",
    seasons: ["cooling"],
    needsLoser: ["first_frost_risk"],
    text: {
      ru: "ночь уже заходит за ноль",
      uk: "ніч уже заходить за нуль",
      en: "the night already dips below zero",
    },
  },
  {
    id: "autumn_first_frost_burden",
    role: "burden",
    topic: "frost",
    seasons: ["cooling"],
    needsLoser: ["first_frost_risk"],
    text: {
      ru: "и первые заморозки уже на подходе",
      uk: "і перші приморозки вже на підході",
      en: "and the first frosts are close",
    },
  },
  {
    id: "autumn_dark_soon_culprit",
    role: "culprit",
    topic: "daylight",
    seasons: ["cooling"],
    needsLoser: ["dark_soon"],
    text: {
      ru: "день кончается раньше, чем дела",
      uk: "день закінчується раніше, ніж справи",
      en: "the day ends sooner than the errands do",
    },
  },
  {
    id: "autumn_early_dark_culprit",
    role: "culprit",
    topic: "daylight",
    seasons: ["cooling"],
    needsLoser: ["early_dark"],
    text: {
      ru: "дело не в градусах, а в том, что света до {h}",
      uk: "річ не в градусах, а в тому, що світла до {h}",
      en: "it is not about degrees: the light lasts only to {h}",
    },
  },
  {
    id: "autumn_sun_break_burden",
    role: "burden",
    topic: "sky",
    seasons: ["cooling"],
    needsLoser: ["sun_break"],
    text: {
      ru: "и солнце покажется только с {h}",
      uk: "і сонце покажеться лише з {h}",
      en: "and the sun only shows from {h}",
    },
  },
  {
    id: "gap_frost_softer",
    role: "gap",
    topic: "gap",
    loserModes: ["frost"],
    text: {
      ru: "{a} в морозе, {b} мягче",
      uk: "{a} у морозі, {b} м'якше",
      en: "{a} is in frost, {b} is milder",
    },
  },
  {
    id: "gap_frost_holds",
    role: "gap",
    topic: "gap",
    loserModes: ["frost"],
    text: {
      ru: "{a} держит мороз, {b} нет",
      uk: "{a} тримає мороз, {b} ні",
      en: "{a} holds the frost, {b} does not",
    },
  },
  {
    id: "gap_frost_without",
    role: "gap",
    topic: "gap",
    loserModes: ["frost"],
    text: {
      ru: "{a} стоит в морозе, {b} обходится без него",
      uk: "{a} стоїть у морозі, {b} обходиться без нього",
      en: "{a} stands in frost, {b} gets none of it",
    },
  },
  {
    id: "gap_slush_cleaner",
    role: "gap",
    topic: "gap",
    loserModes: ["slush"],
    text: {
      ru: "{a} в слякоти, {b} чище",
      uk: "{a} у сльоті, {b} чистіше",
      en: "{a} is in slush, {b} is cleaner",
    },
  },
  {
    id: "gap_slush_mixes",
    role: "gap",
    topic: "gap",
    loserModes: ["slush"],
    text: {
      ru: "{a} месит слякоть, {b} нет",
      uk: "{a} місить сльоту, {b} ні",
      en: "{a} is wading through slush, {b} is not",
    },
  },
  {
    id: "gap_slush_without",
    role: "gap",
    topic: "gap",
    loserModes: ["slush"],
    text: {
      ru: "{a} стоит в слякоти, {b} обходится без неё",
      uk: "{a} стоїть у сльоті, {b} обходиться без неї",
      en: "{a} stands in slush, {b} gets none of it",
    },
  },
  {
    id: "gap_wet_without",
    role: "gap",
    topic: "gap",
    loserModes: ["wet", "downpour", "drizzle"],
    text: {
      ru: "{a} под дождём, {b} без него",
      uk: "{a} під дощем, {b} без нього",
      en: "{a} is under rain, {b} is without it",
    },
  },
  {
    id: "gap_wet_soaks",
    role: "gap",
    topic: "gap",
    loserModes: ["wet", "downpour", "drizzle"],
    text: {
      ru: "{a} мокнет, {b} нет",
      uk: "{a} мокне, {b} ні",
      en: "{a} is getting soaked, {b} is not",
    },
  },
  {
    id: "gap_wet_umbrella",
    role: "gap",
    topic: "gap",
    loserModes: ["wet", "downpour"],
    text: {
      ru: "{a} стоит под дождём, {b} обходится без зонта",
      uk: "{a} стоїть під дощем, {b} обходиться без парасольки",
      en: "{a} stands under rain, {b} needs no umbrella",
    },
  },
  {
    id: "gap_scorch_easier",
    role: "gap",
    topic: "gap",
    loserModes: ["scorch"],
    text: {
      ru: "{a} печёт, {b} легче",
      uk: "{a} пече, {b} легше",
      en: "{a} bakes, {b} has it easier",
    },
  },
  {
    id: "gap_scorch_suffers",
    role: "gap",
    topic: "gap",
    loserModes: ["scorch"],
    text: {
      ru: "{a} изнывает от жары, {b} нет",
      uk: "{a} знемагає від спеки, {b} ні",
      en: "{a} is worn down by heat, {b} is not",
    },
  },
  {
    id: "gap_scorch_without",
    role: "gap",
    topic: "gap",
    loserModes: ["scorch"],
    text: {
      ru: "{a} стоит в пекле, {b} обходится без него",
      uk: "{a} стоїть у спеці, {b} обходиться без нього",
      en: "{a} stands in blazing heat, {b} gets none of it",
    },
  },
  {
    id: "gap_chilly_shivers",
    role: "gap",
    topic: "gap",
    loserModes: ["chilly"],
    text: {
      ru: "{a} зябнет, {b} нет",
      uk: "{a} мерзне, {b} ні",
      en: "{a} is chilled, {b} is not",
    },
  },
  {
    id: "gap_chilly_warmer",
    role: "gap",
    topic: "gap",
    loserModes: ["chilly"],
    text: {
      ru: "{a} в прохладе, {b} теплее",
      uk: "{a} у прохолоді, {b} тепліше",
      en: "{a} is in the chill, {b} is warmer",
    },
  },
  {
    id: "gap_chilly_already",
    role: "gap",
    topic: "gap",
    loserModes: ["chilly"],
    text: {
      ru: "{a} стоит в прохладе, {b} уже в тепле",
      uk: "{a} стоїть у прохолоді, {b} уже в теплі",
      en: "{a} stands in the chill, {b} is already in the warm",
    },
  },
  {
    id: "gap_snow_without",
    role: "gap",
    topic: "gap",
    loserModes: ["snow"],
    text: {
      ru: "{a} под снегом, {b} без снега",
      uk: "{a} під снігом, {b} без снігу",
      en: "{a} is under snow, {b} is without it",
    },
  },
  {
    id: "gap_snow_in",
    role: "gap",
    topic: "gap",
    loserModes: ["snow"],
    text: {
      ru: "{a} в снегу, {b} нет",
      uk: "{a} у снігу, {b} ні",
      en: "{a} is in the snow, {b} is not",
    },
  },
  {
    id: "gap_snow_stands",
    role: "gap",
    topic: "gap",
    loserModes: ["snow"],
    text: {
      ru: "{a} стоит под снегом, {b} обходится без него",
      uk: "{a} стоїть під снігом, {b} обходиться без нього",
      en: "{a} stands under snow, {b} gets none of it",
    },
  },
  {
    id: "gap_brisk_cooler",
    role: "gap",
    topic: "gap",
    loserModes: ["brisk"],
    text: {
      ru: "{a} прохладнее, {b} теплее",
      uk: "{a} прохолодніше, {b} тепліше",
      en: "{a} is cooler, {b} is warmer",
    },
  },
  {
    id: "gap_brisk_jacket",
    role: "gap",
    topic: "gap",
    loserModes: ["brisk"],
    text: {
      ru: "{a} ещё в куртке, {b} уже нет",
      uk: "{a} ще в куртці, {b} вже ні",
      en: "{a} still needs a jacket, {b} no longer does",
    },
  },
  {
    id: "gap_brisk_fresher",
    role: "gap",
    topic: "gap",
    loserModes: ["brisk"],
    text: {
      ru: "{a} свежее, {b} мягче",
      uk: "{a} свіжіше, {b} м'якше",
      en: "{a} is fresher, {b} is gentler",
    },
  },
  {
    id: "gap_warm_water",
    role: "gap",
    topic: "gap",
    loserModes: ["warm"],
    text: {
      ru: "{a} стоит в тепле, {b} уже зовёт к воде",
      uk: "{a} стоїть у теплі, {b} уже кличе до води",
      en: "{a} stands in the warm, {b} is already calling you to the water",
    },
  },
  {
    id: "gap_warm_plain",
    role: "gap",
    topic: "gap",
    loserModes: ["warm"],
    text: {
      ru: "{a} держит обычное тепло, {b} идёт дальше",
      uk: "{a} тримає звичайне тепло, {b} іде далі",
      en: "{a} holds plain warmth, {b} goes further",
    },
  },
  {
    id: "gap_warm_summer",
    role: "gap",
    topic: "gap",
    loserModes: ["warm"],
    text: {
      ru: "{a} просто в тепле, {b} уже в лете",
      uk: "{a} просто в теплі, {b} уже в літі",
      en: "{a} is simply warm, {b} is already in summer",
    },
  },
  {
    id: "gap_apart",
    role: "gap",
    topic: "gap",
    minGap: 6,
    text: {
      ru: "{d}° врозь",
      uk: "{d}° нарізно",
      en: "{d}° apart",
    },
  },
  {
    id: "gap_difference",
    role: "gap",
    topic: "gap",
    minGap: 3,
    text: {
      ru: "разница в {d}°",
      uk: "різниця в {d}°",
      en: "a gap of {d}°",
    },
  },
  {
    id: "gap_two_worlds",
    role: "gap",
    topic: "gap",
    minGap: 12,
    text: {
      ru: "{d}° — это уже два разных мира",
      uk: "{d}° — це вже два різні світи",
      en: "{d}° — that is two different worlds",
    },
  },
  {
    id: "turn_lives_it",
    role: "turn",
    topic: "turn",
    text: {
      ru: "{b} проживает это иначе",
      uk: "{b} проживає це інакше",
      en: "{b} lives it differently",
    },
  },
  {
    id: "turn_stays",
    role: "turn",
    topic: "turn",
    text: {
      ru: "{b} остаётся при {tb}",
      uk: "{b} лишається при {tb}",
      en: "{b} stays at {tb}",
    },
  },
  {
    id: "turn_no_complaints",
    role: "turn",
    topic: "turn",
    text: {
      ru: "{b} на это не жалуется",
      uk: "{b} на це не скаржиться",
      en: "{b} has nothing to complain about",
    },
  },
  {
    id: "turn_apart",
    role: "turn",
    topic: "turn",
    text: {
      ru: "{b} стоит особняком",
      uk: "{b} стоїть осібно",
      en: "{b} stands apart",
    },
  },
  {
    id: "caveat_frost_dry",
    role: "caveat",
    topic: "precip",
    loserModes: ["frost"],
    text: {
      ru: "правда, в мороз хотя бы сухо",
      uk: "правда, у мороз хоча б сухо",
      en: "though frost at least stays dry",
    },
  },
  {
    id: "caveat_cool_dry",
    role: "caveat",
    topic: "precip",
    loserModes: ["chilly", "brisk", "crisp", "overcast", "windy"],
    text: {
      ru: "правда, дождя при этом нет",
      uk: "правда, дощу при цьому немає",
      en: "though there is no rain to go with it",
    },
  },
  {
    id: "caveat_snow_dry",
    role: "caveat",
    topic: "precip",
    loserModes: ["snow"],
    text: {
      ru: "правда, снег сухой, а не каша",
      uk: "правда, сніг сухий, а не каша",
      en: "though the snow is dry, not mush",
    },
  },
  {
    id: "caveat_scorch_dry",
    role: "caveat",
    topic: "precip",
    loserModes: ["scorch"],
    text: {
      ru: "правда, хотя бы без дождя",
      uk: "правда, хоча б без дощу",
      en: "though at least it stays dry",
    },
  },
  {
    id: "extra_frost_hands",
    role: "extraLoser",
    topic: "body",
    loserModes: ["frost"],
    text: {
      ru: "руки без перчаток мёрзнут за минуты",
      uk: "руки без рукавичок мерзнуть за хвилини",
      en: "bare hands go numb in minutes",
    },
  },
  {
    id: "extra_wet_umbrella",
    role: "extraLoser",
    topic: "rain",
    loserModes: ["wet", "downpour"],
    text: {
      ru: "зонт спасает не от всего",
      uk: "парасолька рятує не від усього",
      en: "an umbrella does not cover everything",
    },
  },
  {
    id: "extra_snow_creak",
    role: "extraLoser",
    topic: "precip",
    loserModes: ["snow"],
    text: {
      ru: "снег будет скрипеть под ногами",
      uk: "сніг рипітиме під ногами",
      en: "the snow will creak underfoot",
    },
  },
  {
    id: "extra_scorch_shade",
    role: "extraLoser",
    topic: "sun",
    loserModes: ["scorch"],
    text: {
      ru: "тень будет на вес золота",
      uk: "тінь буде на вагу золота",
      en: "shade is worth its weight in gold",
    },
  },
  {
    id: "extra_slush_shoes",
    role: "extraLoser",
    topic: "precip",
    loserModes: ["slush"],
    text: {
      ru: "обувь промокнет насквозь",
      uk: "взуття промокне наскрізь",
      en: "boots will soak straight through",
    },
  },
  {
    id: "gap_fog_hidden",
    role: "gap",
    topic: "gap",
    loserModes: ["fog"],
    text: {
      ru: "{a} тонет в тумане, {b} видит дальше",
      uk: "{a} тоне в тумані, {b} бачить далі",
      en: "{a} is drowning in fog, {b} can see",
    },
  },
  {
    id: "gap_fog_milk",
    role: "gap",
    topic: "gap",
    loserModes: ["fog"],
    text: {
      ru: "{a} стоит в молоке, {b} нет",
      uk: "{a} стоїть у молоці, {b} ні",
      en: "{a} stands in milk, {b} does not",
    },
  },
  {
    id: "gap_fog_street",
    role: "gap",
    topic: "gap",
    loserModes: ["fog"],
    text: {
      ru: "{a} не видит своей улицы, {b} видит",
      uk: "{a} не бачить своєї вулиці, {b} бачить",
      en: "{a} cannot see its own street, {b} can",
    },
  },
  {
    id: "gap_drizzle_sifts",
    role: "gap",
    topic: "gap",
    loserModes: ["drizzle"],
    text: {
      ru: "{a} моросит, {b} сухо",
      uk: "{a} мрячить, {b} сухо",
      en: "{a} is drizzling, {b} is dry",
    },
  },
  {
    id: "gap_drizzle_damp",
    role: "gap",
    topic: "gap",
    loserModes: ["drizzle"],
    text: {
      ru: "{a} висит в сырости, {b} нет",
      uk: "{a} висить у вогкості, {b} ні",
      en: "{a} hangs in damp, {b} does not",
    },
  },
  {
    id: "gap_drizzle_slow",
    role: "gap",
    topic: "gap",
    loserModes: ["drizzle"],
    text: {
      ru: "{a} мокнет медленно, {b} не мокнет вовсе",
      uk: "{a} мокне поволі, {b} не мокне зовсім",
      en: "{a} soaks slowly, {b} not at all",
    },
  },
  {
    id: "gap_downpour_pours",
    role: "gap",
    topic: "gap",
    loserModes: ["downpour"],
    text: {
      ru: "{a} заливает, {b} стоит сухим",
      uk: "{a} заливає, {b} стоїть сухим",
      en: "{a} is being flooded, {b} stays dry",
    },
  },
  {
    id: "gap_downpour_wall",
    role: "gap",
    topic: "gap",
    loserModes: ["downpour"],
    text: {
      ru: "{a} под стеной воды, {b} без неё",
      uk: "{a} під стіною води, {b} без неї",
      en: "{a} is under a wall of water, {b} is not",
    },
  },
  {
    id: "gap_downpour_waits",
    role: "gap",
    topic: "gap",
    loserModes: ["downpour"],
    text: {
      ru: "{a} пережидает ливень, {b} просто живёт день",
      uk: "{a} перечікує зливу, {b} просто живе день",
      en: "{a} waits out a downpour, {b} just lives the day",
    },
  },
  {
    id: "gap_ice_freezing",
    role: "gap",
    topic: "gap",
    loserModes: ["ice"],
    text: {
      ru: "{a} в ледяном дожде, {b} без него",
      uk: "{a} у крижаному дощі, {b} без нього",
      en: "{a} is in freezing rain, {b} is not",
    },
  },
  {
    id: "gap_ice_slips",
    role: "gap",
    topic: "gap",
    loserModes: ["ice"],
    text: {
      ru: "{a} скользит, {b} стоит твёрдо",
      uk: "{a} ковзає, {b} стоїть твердо",
      en: "{a} is slipping, {b} stands firm",
    },
  },
  {
    id: "gap_ice_rink",
    role: "gap",
    topic: "gap",
    loserModes: ["ice"],
    text: {
      ru: "{a} превращается в каток, {b} нет",
      uk: "{a} перетворюється на ковзанку, {b} ні",
      en: "{a} is turning into a rink, {b} is not",
    },
  },
  {
    id: "gap_windy_blows",
    role: "gap",
    topic: "gap",
    loserModes: ["windy"],
    text: {
      ru: "{a} сдувает с ног, {b} стоит спокойно",
      uk: "{a} збиває з ніг вітром, {b} стоїть спокійно",
      en: "{a} is being blown off its feet, {b} stands calm",
    },
  },
  {
    id: "gap_windy_against",
    role: "gap",
    topic: "gap",
    loserModes: ["windy"],
    text: {
      ru: "{a} идёт против ветра, {b} просто идёт",
      uk: "{a} йде проти вітру, {b} просто йде",
      en: "{a} walks against the wind, {b} just walks",
    },
  },
  {
    id: "gap_windy_hat",
    role: "gap",
    topic: "gap",
    loserModes: ["windy"],
    text: {
      ru: "{a} держит шапку рукой, {b} нет",
      uk: "{a} тримає шапку рукою, {b} ні",
      en: "{a} holds its hat down, {b} does not",
    },
  },
  {
    id: "gap_overcast_grey",
    role: "gap",
    topic: "gap",
    loserModes: ["overcast"],
    text: {
      ru: "{a} под серым небом, {b} нет",
      uk: "{a} під сірим небом, {b} ні",
      en: "{a} is under grey sky, {b} is not",
    },
  },
  {
    id: "gap_overcast_lid",
    role: "gap",
    topic: "gap",
    loserModes: ["overcast"],
    text: {
      ru: "{a} сидит под облаками, {b} на свету",
      uk: "{a} сидить під хмарами, {b} на світлі",
      en: "{a} sits under cloud, {b} in the light",
    },
  },
  {
    id: "gap_overcast_daylight",
    role: "gap",
    topic: "gap",
    loserModes: ["overcast"],
    text: {
      ru: "{a} живёт весь день без света, {b} со светом",
      uk: "{a} живе весь день без світла, {b} зі світлом",
      en: "{a} spends the day without light, {b} with it",
    },
  },
  {
    id: "gap_crisp_clear",
    role: "gap",
    topic: "gap",
    loserModes: ["crisp"],
    text: {
      ru: "{a} в ясной прохладе, {b} теплее",
      uk: "{a} у ясній прохолоді, {b} тепліше",
      en: "{a} is in clear chill, {b} is warmer",
    },
  },
  {
    id: "gap_crisp_sun_no_heat",
    role: "gap",
    topic: "gap",
    loserModes: ["crisp"],
    text: {
      ru: "{a} стоит на солнце и всё равно зябнет, {b} нет",
      uk: "{a} стоїть на сонці й однаково мерзне, {b} ні",
      en: "{a} stands in the sun and still shivers, {b} does not",
    },
  },
  {
    id: "gap_crisp_bright",
    role: "gap",
    topic: "gap",
    loserModes: ["crisp"],
    text: {
      ru: "{a} светит, но не греет, {b} греет",
      uk: "{a} світить, але не гріє, {b} гріє",
      en: "{a} shines without warming, {b} warms",
    },
  },
  {
    id: "culprit_fog",
    role: "culprit",
    topic: "sky",
    loserModes: ["fog"],
    text: {
      ru: "туман сел с утра и не поднимается",
      uk: "туман сів зранку й не підіймається",
      en: "the fog settled at dawn and will not lift",
    },
  },
  {
    id: "culprit_drizzle",
    role: "culprit",
    topic: "rain",
    loserModes: ["drizzle"],
    text: {
      ru: "морось висит в воздухе и не думает кончаться",
      uk: "мжичка висить у повітрі й не думає вщухати",
      en: "the drizzle just hangs there and will not stop",
    },
  },
  {
    id: "culprit_downpour",
    role: "culprit",
    topic: "rain",
    loserModes: ["downpour"],
    text: {
      ru: "ливень идёт стеной",
      uk: "злива йде стіною",
      en: "the rain comes down as a wall",
    },
  },
  {
    id: "culprit_ice",
    role: "culprit",
    topic: "precip",
    loserModes: ["ice"],
    text: {
      ru: "дождь замерзает прямо на асфальте",
      uk: "дощ замерзає просто на асфальті",
      en: "the rain freezes the moment it lands",
    },
  },
  {
    id: "culprit_windy_mode",
    role: "culprit",
    topic: "wind",
    loserModes: ["windy"],
    text: {
      ru: "ветер сегодня и есть вся погода",
      uk: "вітер сьогодні і є вся погода",
      en: "the wind is the whole weather today",
    },
  },
  {
    id: "culprit_overcast",
    role: "culprit",
    topic: "sky",
    loserModes: ["overcast"],
    text: {
      ru: "небо затянуто наглухо",
      uk: "небо затягнуло наглухо",
      en: "the sky is shut tight",
    },
  },
  {
    id: "culprit_crisp_sun",
    role: "culprit",
    topic: "sun",
    seasons: ["cooling"],
    loserModes: ["crisp"],
    text: {
      ru: "солнце светит, но уже не греет",
      uk: "сонце світить, але вже не гріє",
      en: "the sun is out but no longer warms",
    },
  },
  {
    id: "burden_fog_range",
    role: "burden",
    topic: "sky",
    loserModes: ["fog"],
    text: {
      ru: "видно шагов на двадцать",
      uk: "видно кроків на двадцять",
      en: "you can see twenty paces",
    },
  },
  {
    id: "burden_drizzle_since_morning",
    role: "burden",
    topic: "rain",
    loserModes: ["drizzle"],
    text: {
      ru: "и сеет так с самого утра",
      uk: "і мжичить так від самого ранку",
      en: "and it has been sifting since morning",
    },
  },
  {
    id: "burden_downpour_rate",
    role: "burden",
    topic: "rain",
    loserModes: ["downpour"],
    text: {
      ru: "и за полчаса выльется больше, чем за неделю",
      uk: "і за півгодини виллється більше, ніж за тиждень",
      en: "and half an hour will bring more than a week",
    },
  },
  {
    id: "burden_ice_underfoot",
    role: "burden",
    topic: "precip",
    loserModes: ["ice"],
    text: {
      ru: "и под ногами каток",
      uk: "і під ногами ковзанка",
      en: "and it is a rink underfoot",
    },
  },
  {
    id: "burden_windy_gusts",
    role: "burden",
    topic: "wind",
    loserModes: ["windy"],
    text: {
      ru: "и порывами сбивает с шага",
      uk: "і поривами збиває з кроку",
      en: "and the gusts knock you off your stride",
    },
  },
  {
    id: "burden_overcast_no_break",
    role: "burden",
    topic: "sky",
    loserModes: ["overcast"],
    text: {
      ru: "и просвета не будет до вечера",
      uk: "і просвітку не буде до вечора",
      en: "and there will be no break till evening",
    },
  },
  {
    id: "sign_not_for_walks",
    role: "sign",
    topic: "sign",
    loserModes: ["fog", "drizzle", "downpour", "ice", "overcast"],
    text: {
      ru: "и это уже не про прогулки",
      uk: "і це вже не про прогулянки",
      en: "and this is no longer walking weather",
    },
  },
  {
    id: "sign_without_thermometer",
    role: "sign",
    topic: "sign",
    text: {
      ru: "и разница видна без градусника",
      uk: "і різницю видно без градусника",
      en: "and you can see the difference without a thermometer",
    },
  },
  {
    id: "caveat_fog_calm",
    role: "caveat",
    topic: "wind",
    loserModes: ["fog"],
    text: {
      ru: "правда, ветра при этом нет совсем",
      uk: "щоправда, вітру при цьому немає зовсім",
      en: "though there is no wind at all",
    },
  },
  {
    id: "caveat_drizzle_not_cold",
    role: "caveat",
    topic: "temp",
    loserModes: ["drizzle"],
    text: {
      ru: "правда, и холодно при этом не будет",
      uk: "щоправда, і холодно при цьому не буде",
      en: "though it will not be cold with it",
    },
  },
  {
    id: "caveat_downpour_after",
    role: "caveat",
    topic: "sky",
    loserModes: ["downpour"],
    text: {
      ru: "зато после такого воздух станет чистым",
      uk: "зате після такого повітря стане чистим",
      en: "but the air will be washed clean after",
    },
  },
  {
    id: "caveat_windy_dries",
    role: "caveat",
    topic: "home",
    loserModes: ["windy"],
    text: {
      ru: "зато бельё высохнет за час",
      uk: "зате білизна висохне за годину",
      en: "but laundry will dry in an hour",
    },
  },
  {
    id: "caveat_overcast_no_frost",
    role: "caveat",
    topic: "frost",
    loserModes: ["overcast"],
    text: {
      ru: "зато под облаками ночью не подморозит",
      uk: "зате під хмарами вночі не прихопить",
      en: "but under cloud the night will not freeze",
    },
  },
  {
    id: "extra_fog_lights",
    role: "extraLoser",
    topic: "sky",
    loserModes: ["fog"],
    text: {
      ru: "фары в тумане больше слепят, чем помогают",
      uk: "фари в тумані більше сліплять, ніж допомагають",
      en: "headlights blind more than they help in this",
    },
  },
  {
    id: "extra_drizzle_under_umbrella",
    role: "extraLoser",
    topic: "rain",
    loserModes: ["drizzle"],
    text: {
      ru: "мелкое достаёт и из-под зонта",
      uk: "дрібне дістає й з-під парасольки",
      en: "the fine stuff gets you even under an umbrella",
    },
  },
  {
    id: "extra_downpour_drains",
    role: "extraLoser",
    topic: "rain",
    loserModes: ["downpour"],
    text: {
      ru: "ливнёвки такого не держат",
      uk: "зливова каналізація такого не тримає",
      en: "the drains will not keep up",
    },
  },
  {
    id: "extra_ice_railing",
    role: "extraLoser",
    topic: "precip",
    loserModes: ["ice"],
    text: {
      ru: "за перила держаться не стыдно",
      uk: "триматися за поручні не соромно",
      en: "holding the railing is no shame today",
    },
  },
  {
    id: "extra_windy_door",
    role: "extraLoser",
    topic: "wind",
    loserModes: ["windy"],
    text: {
      ru: "дверь придётся придерживать двумя руками",
      uk: "двері доведеться притримувати двома руками",
      en: "the door will need both hands",
    },
  },
  {
    id: "extra_overcast_dusk",
    role: "extraLoser",
    topic: "daylight",
    seasons: ["cooling", "winter"],
    loserModes: ["overcast"],
    text: {
      ru: "к четырём станет совсем сумрачно",
      uk: "до четвертої стане зовсім сутінково",
      en: "by four it will be properly gloomy",
    },
  },
  {
    id: "loser_fog_road",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["fog"],
    text: {
      ru: "Дорога сегодня ползком: дальше капота ничего не разобрать",
      uk: "Дорога сьогодні поповзом: далі капота нічого не розібрати",
      en: "Any drive today is a crawl: nothing is visible past the hood",
    },
  },
  {
    id: "loser_fog_double_time",
    role: "adviceLoser",
    topic: "time",
    loserModes: ["fog"],
    text: {
      ru: "На любой путь закладывать вдвое больше времени",
      uk: "На будь-яку дорогу закладати вдвічі більше часу",
      en: "Give any trip twice the time you would normally",
    },
  },
  {
    id: "loser_fog_damp",
    role: "adviceLoser",
    topic: "body",
    loserModes: ["fog"],
    text: {
      ru: "Сырость лезет под куртку, хотя дождя нет",
      uk: "Вогкість лізе під куртку, хоча дощу немає",
      en: "The damp gets under your jacket though no rain falls",
    },
  },
  {
    id: "loser_fog_visible",
    role: "adviceLoser",
    topic: "body",
    loserModes: ["fog"],
    text: {
      ru: "Выходить лучше в чём-то заметном: вас не видно за десять шагов",
      uk: "Виходити краще в чомусь помітному: вас не видно за десять кроків",
      en: "Wear something visible: you disappear ten steps away",
    },
  },
  {
    id: "loser_fog_landmarks",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["fog"],
    text: {
      ru: "Даже знакомый путь придётся искать заново",
      uk: "Навіть знайому дорогу доведеться шукати наново",
      en: "Even a familiar route has to be found again",
    },
  },
  {
    id: "loser_fog_noon",
    role: "adviceLoser",
    topic: "time",
    loserModes: ["fog"],
    text: {
      ru: "К полудню обычно поднимается, и до этого спешить некуда",
      uk: "До полудня зазвичай підіймається, і до того поспішати нікуди",
      en: "It usually lifts by noon, so there is no hurry before that",
    },
  },
  {
    id: "loser_fog_home",
    role: "adviceLoser",
    topic: "home",
    loserModes: ["fog"],
    text: {
      ru: "Идеальный день для того, чтобы никуда не идти",
      uk: "Ідеальний день для того, щоб нікуди не йти",
      en: "A perfect day to go nowhere at all",
    },
  },
  {
    id: "loser_fog_nothing_to_see",
    role: "adviceLoser",
    topic: "sky",
    loserModes: ["fog"],
    text: {
      ru: "Всё, ради чего стоит выйти, сегодня всё равно не разглядеть",
      uk: "Усе, заради чого варто вийти, сьогодні однаково не роздивитися",
      en: "Whatever is worth going out for cannot be seen anyway",
    },
  },
  {
    id: "loser_drizzle_hood",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["drizzle"],
    text: {
      ru: "Зонт бесполезен, такое достаёт со всех сторон — капюшон надёжнее",
      uk: "Парасолька марна, таке дістає з усіх боків — каптур надійніший",
      en: "An umbrella is useless here, a hood holds better",
    },
  },
  {
    id: "loser_drizzle_slow_soak",
    role: "adviceLoser",
    topic: "body",
    loserModes: ["drizzle"],
    text: {
      ru: "Промокнешь не сразу, а через полчаса и насквозь",
      uk: "Промокнеш не одразу, а за півгодини й наскрізь",
      en: "You stay dry for half an hour, then soak right through",
    },
  },
  {
    id: "loser_drizzle_dashes",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["drizzle"],
    text: {
      ru: "Выходить можно, но короткими перебежками",
      uk: "Виходити можна, але короткими перебіжками",
      en: "Going out works only in short dashes",
    },
  },
  {
    id: "loser_drizzle_nothing_dries",
    role: "adviceLoser",
    topic: "home",
    loserModes: ["drizzle"],
    text: {
      ru: "Ничего не высохнет: ни куртка, ни обувь",
      uk: "Ніщо не висохне: ні куртка, ні взуття",
      en: "Nothing will dry today, not the coat, not the shoes",
    },
  },
  {
    id: "loser_drizzle_bag",
    role: "adviceLoser",
    topic: "body",
    loserModes: ["drizzle"],
    text: {
      ru: "Всё, что должно остаться сухим, лучше нести в пакете",
      uk: "Усе, що має лишитися сухим, краще нести в пакеті",
      en: "Anything that must stay dry travels in a bag",
    },
  },
  {
    id: "loser_drizzle_no_wait",
    role: "adviceLoser",
    topic: "time",
    loserModes: ["drizzle"],
    text: {
      ru: "Пережидать нечего, так и будет висеть до вечера",
      uk: "Перечікувати нема чого, так і висітиме до вечора",
      en: "There is nothing to wait out, it hangs there till evening",
    },
  },
  {
    id: "loser_drizzle_joyless",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["drizzle"],
    text: {
      ru: "Дела на улице не отменяются, просто радости в них мало",
      uk: "Справи надворі не скасовуються, просто радості в них мало",
      en: "Outdoor errands still work, they are just joyless",
    },
  },
  {
    id: "loser_downpour_wait",
    role: "adviceLoser",
    topic: "time",
    loserModes: ["downpour"],
    text: {
      ru: "Полчаса под крышей — и можно идти дальше",
      uk: "Півгодини під дахом — і можна йти далі",
      en: "Half an hour under a roof and you can move on",
    },
  },
  {
    id: "loser_downpour_umbrella_fails",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["downpour"],
    text: {
      ru: "Зонт не спасёт: вода идёт и снизу",
      uk: "Парасолька не врятує: вода йде й знизу",
      en: "An umbrella will not save you, the water comes from below too",
    },
  },
  {
    id: "loser_downpour_shoes",
    role: "adviceLoser",
    topic: "body",
    loserModes: ["downpour"],
    text: {
      ru: "Обувь решает всё, лужи будут по щиколотку",
      uk: "Взуття вирішує все, калюжі будуть по кісточку",
      en: "Shoes decide the day, the puddles are ankle deep",
    },
  },
  {
    id: "loser_downpour_road",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["downpour"],
    text: {
      ru: "Любая поездка растянется вдвое, дороги зальёт",
      uk: "Будь-яка поїздка розтягнеться вдвічі, дороги заллє",
      en: "Every trip doubles, the roads go under water",
    },
  },
  {
    id: "loser_downpour_windows",
    role: "adviceLoser",
    topic: "home",
    loserModes: ["downpour"],
    text: {
      ru: "Окна лучше закрыть, иначе зальёт подоконник",
      uk: "Вікна краще зачинити, інакше заллє підвіконня",
      en: "Shut the windows or the sill takes the water",
    },
  },
  {
    id: "loser_downpour_evening",
    role: "adviceLoser",
    topic: "time",
    loserModes: ["downpour"],
    text: {
      ru: "К вечеру сойдёт, а до этого выходить смысла нет",
      uk: "До вечора зійде, а до того виходити сенсу немає",
      en: "It clears by evening, before that there is no point",
    },
  },
  {
    id: "loser_downpour_honest_excuse",
    role: "adviceLoser",
    topic: "home",
    loserModes: ["downpour"],
    text: {
      ru: "Есть честный повод не выходить вовсе",
      uk: "Є чесний привід не виходити взагалі",
      en: "You have an honest excuse to stay in",
    },
  },
  {
    id: "loser_ice_steps",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["ice"],
    text: {
      ru: "Каждый шаг придётся считать, под ногами лёд",
      uk: "Кожен крок доведеться рахувати, під ногами лід",
      en: "Every step has to be counted, it is ice underfoot",
    },
  },
  {
    id: "loser_ice_wait_sand",
    role: "adviceLoser",
    topic: "time",
    loserModes: ["ice"],
    text: {
      ru: "Лучший план — не выходить, пока не посыпят",
      uk: "Найкращий план — не виходити, доки не посиплють",
      en: "The best plan is to wait until they grit the pavement",
    },
  },
  {
    id: "loser_ice_sole",
    role: "adviceLoser",
    topic: "body",
    loserModes: ["ice"],
    text: {
      ru: "Гладкая подошва сегодня опаснее холода",
      uk: "Гладка підошва сьогодні небезпечніша за холод",
      en: "A smooth sole is more dangerous than the cold today",
    },
  },
  {
    id: "loser_ice_car",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["ice"],
    text: {
      ru: "Машину лучше не трогать: тормозить будет нечем",
      uk: "Машину краще не чіпати: гальмувати буде нічим",
      en: "Leave the car alone, there is nothing to brake against",
    },
  },
  {
    id: "loser_ice_hands",
    role: "adviceLoser",
    topic: "body",
    loserModes: ["ice"],
    text: {
      ru: "Руки держать свободными, не в карманах",
      uk: "Руки тримати вільними, не в кишенях",
      en: "Keep your hands out of your pockets",
    },
  },
  {
    id: "loser_ice_time",
    role: "adviceLoser",
    topic: "time",
    loserModes: ["ice"],
    text: {
      ru: "На дорогу заложить вдвое больше времени",
      uk: "На дорогу закласти вдвічі більше часу",
      en: "Give the walk twice the time",
    },
  },
  {
    id: "loser_windy_dense",
    role: "adviceLoser",
    topic: "body",
    loserModes: ["windy"],
    text: {
      ru: "Нужна не толстая куртка, а плотная — ветер выдует любое тепло",
      uk: "Потрібна не товста куртка, а щільна — вітер видує будь-яке тепло",
      en: "You need a tight jacket rather than a thick one, the wind takes any warmth",
    },
  },
  {
    id: "loser_windy_hat",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["windy"],
    text: {
      ru: "Всё, что может слететь, лучше оставить дома",
      uk: "Усе, що може злетіти, краще лишити вдома",
      en: "Anything that can blow off should stay home",
    },
  },
  {
    id: "loser_windy_back",
    role: "adviceLoser",
    topic: "time",
    loserModes: ["windy"],
    text: {
      ru: "Спиной к ветру идти легко, обратно — вдвое дольше",
      uk: "Спиною до вітру йти легко, назад — удвічі довше",
      en: "Walking with the wind is easy, coming back takes twice as long",
    },
  },
  {
    id: "loser_windy_balcony",
    role: "adviceLoser",
    topic: "home",
    loserModes: ["windy"],
    text: {
      ru: "С балкона убрать всё, что не привязано",
      uk: "З балкона прибрати все, що не прив'язане",
      en: "Clear the balcony of anything loose",
    },
  },
  {
    id: "loser_windy_trees",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["windy"],
    text: {
      ru: "Под деревьями и вывесками сегодня не стоять",
      uk: "Під деревами й вивісками сьогодні не стояти",
      en: "Do not linger under trees or signboards",
    },
  },
  {
    id: "loser_windy_no_airing",
    role: "adviceLoser",
    topic: "home",
    loserModes: ["windy"],
    text: {
      ru: "Проветривать не нужно, само выдует за минуту",
      uk: "Провітрювати не треба, само видує за хвилину",
      en: "No need to air the place, a minute does it",
    },
  },
  {
    id: "loser_overcast_before_noon",
    role: "adviceLoser",
    topic: "time",
    loserModes: ["overcast"],
    text: {
      ru: "Света не прибавится, и дела лучше закончить до обеда",
      uk: "Світла не побільшає, і справи краще скінчити до обіду",
      en: "The light will not improve, finish things before noon",
    },
  },
  {
    id: "loser_overcast_no_sun",
    role: "adviceLoser",
    topic: "sky",
    loserModes: ["overcast"],
    text: {
      ru: "Зонт не нужен, но и солнца сегодня не будет",
      uk: "Парасолька не потрібна, але й сонця сьогодні не буде",
      en: "No umbrella needed, and no sun either",
    },
  },
  {
    id: "loser_overcast_laundry",
    role: "adviceLoser",
    topic: "home",
    loserModes: ["overcast"],
    text: {
      ru: "На улице бельё сохнуть не станет",
      uk: "Надворі білизна сохнути не буде",
      en: "Laundry will not dry outside today",
    },
  },
  {
    id: "loser_overcast_lamp",
    role: "adviceLoser",
    topic: "home",
    loserModes: ["overcast"],
    text: {
      ru: "Дома придётся жечь свет с самого утра",
      uk: "Удома доведеться палити світло від самого ранку",
      en: "The lights stay on indoors from morning",
    },
  },
  {
    id: "loser_overcast_free",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["overcast"],
    text: {
      ru: "Выйти можно в чём угодно: ни печёт, ни мочит",
      uk: "Вийти можна в чому завгодно: ні пече, ні мочить",
      en: "You can go out in anything, nothing burns and nothing soaks",
    },
  },
  {
    id: "loser_crisp_jacket",
    role: "adviceLoser",
    topic: "body",
    loserModes: ["crisp"],
    text: {
      ru: "Солнце светит, но не греет — куртку снимать рано",
      uk: "Сонце світить, але не гріє — куртку знімати рано",
      en: "The sun is out but gives no heat, keep the jacket on",
    },
  },
  {
    id: "loser_crisp_shade",
    role: "adviceLoser",
    topic: "sun",
    loserModes: ["crisp"],
    text: {
      ru: "На солнце терпимо, в тени сразу зябко",
      uk: "На сонці стерпно, у тіні одразу зимно",
      en: "Bearable in the sun, cold the moment you step into shade",
    },
  },
  {
    id: "winner_crisp_walk",
    role: "adviceWinner",
    topic: "adviceWinner",
    winnerModes: ["crisp"],
    text: {
      ru: "ясно и свежо — пройтись и не вспотеть",
      uk: "ясно і свіжо — пройтися й не спітніти",
      en: "clear and fresh, a walk without breaking a sweat",
    },
  },
  {
    id: "winner_crisp_light",
    role: "adviceWinner",
    topic: "daylight",
    winnerModes: ["crisp"],
    text: {
      ru: "света вдоволь, и дела на улице даются легко",
      uk: "світла вдосталь, і справи надворі даються легко",
      en: "plenty of light, and everything outdoors comes easy",
    },
  },
  {
    id: "winner_crisp_no_umbrella",
    role: "adviceWinner",
    topic: "sky",
    winnerModes: ["crisp"],
    text: {
      ru: "сухо и ясно, зонт можно оставить дома",
      uk: "сухо і ясно, парасольку можна лишити вдома",
      en: "dry and clear, the umbrella stays home",
    },
  },
  {
    id: "winner_crisp_leaves",
    role: "adviceWinner",
    topic: "season",
    seasons: ["cooling"],
    winnerModes: ["crisp"],
    text: {
      ru: "осеннее солнце и сухо под ногами — большего не надо",
      uk: "осіннє сонце й сухо під ногами — більшого й не треба",
      en: "autumn sun and dry ground, nothing more is needed",
    },
  },
  {
    id: "winner_crisp_short_day",
    role: "adviceWinner",
    topic: "daylight",
    seasons: ["cooling"],
    winnerModes: ["crisp"],
    text: {
      ru: "светлого времени немного, зато оно всё ваше",
      uk: "світлого часу небагато, зате воно все ваше",
      en: "the daylight is short but all of it is yours",
    },
  },
  {
    id: "winner_crisp_one_layer",
    role: "adviceWinner",
    topic: "body",
    winnerModes: ["crisp"],
    text: {
      ru: "куртка нужна, но ничего сверх неё",
      uk: "куртка потрібна, але нічого понад неї",
      en: "a jacket is enough, nothing on top of it",
    },
  },
  {
    id: "winner_crisp_now",
    role: "adviceWinner",
    topic: "time",
    winnerModes: ["crisp"],
    text: {
      ru: "к вечеру заберёт, а пока лучшего дня не будет",
      uk: "надвечір забере, а поки кращого дня не буде",
      en: "it will bite by evening, but right now there is no better day",
    },
  },
  {
    id: "winner_overcast_dry",
    role: "adviceWinner",
    topic: "sky",
    winnerModes: ["overcast"],
    text: {
      ru: "серо, зато сухо и без зонта",
      uk: "сіро, зате сухо й без парасольки",
      en: "grey, but dry and umbrella free",
    },
  },
  {
    id: "winner_overcast_nothing_stops",
    role: "adviceWinner",
    topic: "adviceWinner",
    winnerModes: ["overcast"],
    text: {
      ru: "выйти ничего не мешает, кроме серого неба",
      uk: "вийти ніщо не заважає, крім сірого неба",
      en: "nothing stops you going out except the grey",
    },
  },
  {
    id: "winner_overcast_mild",
    role: "adviceWinner",
    topic: "temp",
    winnerModes: ["overcast"],
    text: {
      ru: "без солнца, но и без крайностей",
      uk: "без сонця, але й без крайнощів",
      en: "no sun, and no extremes either",
    },
  },
  {
    id: "loser_wet_autumn_shoes",
    role: "adviceLoser",
    topic: "body",
    seasons: ["cooling"],
    loserModes: ["wet", "downpour"],
    text: {
      ru: "Обувь к вечеру промокнет всё равно, лучше та, что не жалко",
      uk: "Взуття надвечір промокне однаково, краще те, що не шкода",
      en: "Your shoes soak through by evening anyway, wear the ones you can ruin",
    },
  },
  {
    id: "loser_wet_autumn_dry_slow",
    role: "adviceLoser",
    topic: "home",
    seasons: ["cooling"],
    loserModes: ["wet", "drizzle"],
    text: {
      ru: "Высохнуть до завтра не успеет ничего",
      uk: "Висохнути до завтра не встигне ніщо",
      en: "Nothing will be dry by tomorrow",
    },
  },
  {
    id: "loser_wet_autumn_one_trip",
    role: "adviceLoser",
    topic: "time",
    seasons: ["cooling"],
    loserModes: ["wet", "downpour", "drizzle"],
    text: {
      ru: "Все дела лучше свести в один выход",
      uk: "Усі справи краще звести в один вихід",
      en: "Fold every errand into a single trip out",
    },
  },
  {
    id: "loser_wet_autumn_hood",
    role: "adviceLoser",
    topic: "adviceLoser",
    seasons: ["cooling"],
    loserModes: ["wet", "drizzle"],
    text: {
      ru: "Капюшон полезнее зонта: руки останутся свободными",
      uk: "Каптур корисніший за парасольку: руки лишаться вільними",
      en: "A hood beats an umbrella, your hands stay free",
    },
  },
  {
    id: "loser_chilly_autumn_moving",
    role: "adviceLoser",
    topic: "body",
    seasons: ["cooling"],
    loserModes: ["chilly", "overcast"],
    text: {
      ru: "Тепла хватит ровно до тех пор, пока идёшь",
      uk: "Тепла вистачить рівно доти, доки йдеш",
      en: "You stay warm exactly as long as you keep moving",
    },
  },
  {
    id: "loser_chilly_autumn_hands",
    role: "adviceLoser",
    topic: "body",
    seasons: ["cooling"],
    loserModes: ["chilly"],
    text: {
      ru: "Руки замёрзнут первыми, перчатки уже пора",
      uk: "Руки змерзнуть першими, рукавички вже час",
      en: "Your hands go first, it is glove season",
    },
  },
  {
    id: "loser_chilly_autumn_evening",
    role: "adviceLoser",
    topic: "time",
    seasons: ["cooling"],
    loserModes: ["chilly", "crisp"],
    text: {
      ru: "Днём терпимо, а после заката заберёт резко",
      uk: "Удень стерпно, а після заходу забере різко",
      en: "Fine by day, then it bites the moment the sun goes",
    },
  },
  {
    id: "loser_chilly_autumn_warm_drink",
    role: "adviceLoser",
    topic: "adviceLoser",
    seasons: ["cooling"],
    loserModes: ["chilly", "crisp"],
    text: {
      ru: "Тёплое с собой сегодня не лишнее",
      uk: "Тепле з собою сьогодні не зайве",
      en: "Something hot in a flask will not go to waste",
    },
  },
  {
    id: "loser_slush_autumn_hundred_metres",
    role: "adviceLoser",
    topic: "body",
    seasons: ["cooling"],
    loserModes: ["slush"],
    text: {
      ru: "Ноги промокнут за первые сто метров",
      uk: "Ноги промокнуть за перші сто метрів",
      en: "Your feet are wet within a hundred metres",
    },
  },
  {
    id: "loser_slush_autumn_wash",
    role: "adviceLoser",
    topic: "home",
    seasons: ["cooling"],
    loserModes: ["slush"],
    text: {
      ru: "Всё, что ниже колена, придётся отмывать",
      uk: "Усе, що нижче коліна, доведеться відмивати",
      en: "Everything below the knee will need washing",
    },
  },
  {
    id: "loser_frost_autumn_early",
    role: "adviceLoser",
    topic: "frost",
    seasons: ["cooling"],
    loserModes: ["frost"],
    text: {
      ru: "Первый холод обманывает: одеться нужно теплее, чем кажется",
      uk: "Перший холод обманює: вдягтися треба тепліше, ніж здається",
      en: "The first cold snap lies, dress warmer than it looks",
    },
  },
  {
    id: "loser_frost_autumn_plants",
    role: "adviceLoser",
    topic: "home",
    seasons: ["cooling"],
    loserModes: ["frost"],
    text: {
      ru: "Всё живое с балкона лучше занести",
      uk: "Усе живе з балкона краще занести",
      en: "Bring anything living in off the balcony",
    },
  },
  {
    id: "winner_brisk_autumn_dry_leaves",
    role: "adviceWinner",
    topic: "season",
    seasons: ["cooling"],
    winnerModes: ["brisk", "crisp"],
    text: {
      ru: "листья сухие, и обувь останется чистой",
      uk: "листя сухе, і взуття лишиться чистим",
      en: "the leaves are dry and your shoes stay clean",
    },
  },
  {
    id: "winner_brisk_autumn_last",
    role: "adviceWinner",
    topic: "time",
    seasons: ["cooling"],
    winnerModes: ["brisk", "crisp", "warm"],
    text: {
      ru: "таких дней осталось немного",
      uk: "таких днів лишилося небагато",
      en: "there are not many days like this left",
    },
  },
  {
    id: "loser_ice_errand_later",
    role: "adviceLoser",
    topic: "home",
    loserModes: ["ice"],
    text: {
      ru: "Всё, что можно отложить на завтра, лучше отложить",
      uk: "Усе, що можна відкласти на завтра, краще відкласти",
      en: "Anything that can wait until tomorrow should",
    },
  },
  {
    id: "loser_frost_autumn_morning",
    role: "adviceLoser",
    topic: "time",
    seasons: ["cooling"],
    loserModes: ["frost"],
    text: {
      ru: "Утром прихватит, к обеду отпустит — выходить лучше позже",
      uk: "Зранку прихопить, до обіду відпустить — виходити краще пізніше",
      en: "It bites in the morning and lets go by noon, so go out later",
    },
  },
  {
    id: "loser_overcast_no_shadow",
    role: "adviceLoser",
    topic: "time",
    loserModes: ["overcast"],
    text: {
      ru: "Без солнца время теряется: часы придётся смотреть чаще",
      uk: "Без сонця час губиться: на годинник доведеться дивитися частіше",
      en: "Without sun you lose track of time, check the clock more often",
    },
  },
  {
    id: "loser_crisp_wind_bite",
    role: "adviceLoser",
    topic: "wind",
    loserModes: ["crisp"],
    text: {
      ru: "Пока стоишь на месте, холод найдёт всё, что не закрыто",
      uk: "Поки стоїш на місці, холод знайде все, що не закрите",
      en: "Stand still and the cold finds everything you left open",
    },
  },
  {
    id: "loser_crisp_early_dark",
    role: "adviceLoser",
    topic: "daylight",
    seasons: ["cooling"],
    loserModes: ["crisp"],
    text: {
      ru: "Тепло уйдёт вместе с солнцем, и рассчитывать надо на это",
      uk: "Тепло піде разом із сонцем, і розраховувати треба на це",
      en: "The warmth leaves with the sun, plan around that",
    },
  },
  {
    id: "loser_windy_talk",
    role: "adviceLoser",
    topic: "adviceLoser",
    loserModes: ["windy"],
    text: {
      ru: "Разговаривать на улице почти не выйдет — ветер съедает слова",
      uk: "Розмовляти надворі майже не вийде — вітер з'їдає слова",
      en: "Talking outside barely works, the wind eats the words",
    },
  },
  {
    id: "loser_windy_bike",
    role: "adviceLoser",
    topic: "body",
    loserModes: ["windy"],
    text: {
      ru: "Всё, что едет на двух колёсах, сегодня даётся вдвое тяжелее",
      uk: "Усе, що їде на двох колесах, сьогодні дається вдвічі важче",
      en: "Anything on two wheels costs twice the effort",
    },
  },
  {
    id: "loser_slush_autumn_transport",
    role: "adviceLoser",
    topic: "time",
    seasons: ["cooling"],
    loserModes: ["slush"],
    text: {
      ru: "Пешком сегодня дольше, чем кажется",
      uk: "Пішки сьогодні довше, ніж здається",
      en: "Walking takes longer than it looks",
    },
  },
  {
    id: "loser_slush_dry_pair",
    role: "adviceLoser",
    topic: "home",
    loserModes: ["slush"],
    text: {
      ru: "Сменную пару лучше держать там, куда идёшь",
      uk: "Змінну пару краще тримати там, куди йдеш",
      en: "Keep a dry pair waiting wherever you are heading",
    },
  },
  {
    id: "loser_slush_hem",
    role: "adviceLoser",
    topic: "body",
    loserModes: ["slush"],
    text: {
      ru: "Длинное сегодня лучше не надевать вовсе",
      uk: "Довге сьогодні краще не вдягати взагалі",
      en: "Leave anything long-hemmed at home",
    },
  },
];
