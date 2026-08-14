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
  | "sameAdvice";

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
  | "same";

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
    sign: { linked: [" — ", ", и "], plain: [" — ", ", "] },
    numbers: { linked: [": ", " — "], plain: [": ", " — "] },
    culprit: { linked: [", а ", ". ", ", и "], plain: [", "] },
    burden: { linked: [", ", ", к тому же ", " и "], plain: [", "] },
    adviceLoser: {
      linked: [", поэтому ", ", так что ", ". Поэтому "],
      plain: [", "],
    },
    extraLoser: {
      linked: [", и ещё ", ", заодно ", ", при этом "],
      plain: [", "],
    },
    caveat: {
      linked: [", но ", ", правда, ", ", зато "],
      plain: [", "],
    },
    turn: { linked: [". А вот ", ". Зато ", ". А "], plain: [". "] },
    adviceWinner: { linked: [", так что ", " — ", ": "], plain: [", "] },
    same: { linked: [""], plain: [""] },
    sameTime: { linked: [" — ", ", "], plain: [" — ", ", "] },
    sameAdvice: { linked: [", так что ", ". "], plain: [", "] },
  },
  uk: {
    gap: { linked: [""], plain: [""] },
    sign: { linked: [" — ", ", і "], plain: [" — ", ", "] },
    numbers: { linked: [": ", " — "], plain: [": ", " — "] },
    culprit: { linked: [", а ", ". ", ", і "], plain: [", "] },
    burden: { linked: [", ", ", до того ж ", " і "], plain: [", "] },
    adviceLoser: {
      linked: [", тому ", ", тож ", ". Тому "],
      plain: [", "],
    },
    extraLoser: {
      linked: [", і ще ", ", заразом ", ", при цьому "],
      plain: [", "],
    },
    caveat: {
      linked: [", але ", ", правда, ", ", зате "],
      plain: [", "],
    },
    turn: { linked: [". А от ", ". Зате ", ". А "], plain: [". "] },
    adviceWinner: { linked: [", тож ", " — ", ": "], plain: [", "] },
    same: { linked: [""], plain: [""] },
    sameTime: { linked: [" — ", ", "], plain: [" — ", ", "] },
    sameAdvice: { linked: [", тож ", ". "], plain: [", "] },
  },
  en: {
    gap: { linked: [""], plain: [""] },
    sign: { linked: [" — ", ", and "], plain: [" — ", ", "] },
    numbers: { linked: [": ", " — "], plain: [": ", " — "] },
    culprit: { linked: [", and ", ". ", " — "], plain: [", "] },
    burden: { linked: [", ", ", and ", " — "], plain: [", "] },
    adviceLoser: { linked: [", so ", ". So "], plain: [", "] },
    extraLoser: {
      linked: [", and also ", ", meanwhile "],
      plain: [", "],
    },
    caveat: {
      linked: [", but ", ", though ", " — still, "],
      plain: [", "],
    },
    turn: { linked: [". Meanwhile ", ". Then again "], plain: [". "] },
    adviceWinner: { linked: [", so ", " — ", ": "], plain: [", "] },
    same: { linked: [""], plain: [""] },
    sameTime: { linked: [" — ", ", "], plain: [" — ", ", "] },
    sameAdvice: { linked: [", so ", ". "], plain: [", "] },
  },
};

export const REQUIRED_ROLES: LinkRole[] = ["gap", "turn"];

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
    loserModes: ["wet"],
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
    loserModes: ["wet", "slush"],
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
    loserModes: ["wet"],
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
    winnerModes: ["warm", "brisk"],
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
    winnerModes: ["brisk", "chilly"],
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
    winnerModes: ["warm", "brisk", "beach"],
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
    winnerModes: ["wet", "slush", "scorch", "frost"],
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
];
