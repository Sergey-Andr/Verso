import {
  DailyWeatherForecastData,
  WeatherForecastData,
} from "@/types/forecast";

export type DayTalkWhen =
  | "soon"
  | "before_lunch"
  | "lunch"
  | "afternoon"
  | "evening"
  | "late";

export type DayTalk = {
  key: string;
  base: string;
  when?: DayTalkWhen;
};

type Day = DailyWeatherForecastData;
type Wet = "rain" | "snow" | "thunder" | "ice";

export const TOMORROW_FROM_HOUR = 20;
const DAY_START = 7;
const DAY_END = 21;
const WET_DAY_HOURS = 3;
const RECENT_HOURS = 3;
const EVENING = 17;
const STRONG_WIND = 25;
const STRONG_GUST = 40;

const wetKind = (code: number): Wet | null => {
  if (!Number.isFinite(code) || code < 51) return null;
  if (code >= 95) return "thunder";
  if (code === 66 || code === 67) return "ice";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  return "rain";
};

const codes = (day?: Day) =>
  Array.isArray(day?.hourlyWeatherCode)
    ? day!.hourlyWeatherCode!.map(Number)
    : [];

const hoursOf = (from: number, to: number) =>
  Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

export const whenOf = (target: number, now: number): DayTalkWhen => {
  if (target - now <= 2) return "soon";
  if (target <= 11) return "before_lunch";
  if (target <= 14) return "lunch";
  if (target <= 16) return "afternoon";
  if (target <= 19) return "evening";
  return "late";
};

export const isWetDay = (day?: Day) => {
  const c = codes(day);
  return (
    hoursOf(DAY_START, DAY_END).filter((h) => wetKind(c[h])).length >=
    WET_DAY_HOURS
  );
};

const litHours = (day: Day | undefined, from = DAY_START) =>
  hoursOf(from, DAY_END).filter((h) => (day?.isDay?.[h] ?? 0) === 1);

const share = (
  day: Day | undefined,
  hours: number[],
  test: (c: number) => boolean,
) => {
  const c = codes(day);
  return hours.length
    ? hours.filter((h) => test(c[h])).length / hours.length
    : 0;
};

const isSunnyCode = (c: number) => c === 0 || c === 1;
const isGreyCode = (c: number) =>
  c === 3 || c === 45 || c === 48 || !!wetKind(c);

const isGreyDay = (day?: Day) => share(day, litHours(day), isGreyCode) >= 0.7;
const isSunnyDay = (day?: Day) => share(day, litHours(day), isSunnyCode) >= 0.6;

const strongAt = (day: Day, h: number) =>
  (day.windSpeed?.[h] ?? 0) >= STRONG_WIND ||
  (day.windGusts?.[h] ?? 0) >= STRONG_GUST;

const wetRuns = (day: Day, from: number) => {
  const c = codes(day);
  const runs: { from: number; to: number }[] = [];
  hoursOf(from, DAY_END).forEach((h) => {
    if (!wetKind(c[h])) return;
    const last = runs[runs.length - 1];
    if (last && h - last.to <= 2) last.to = h;
    else runs.push({ from: h, to: h });
  });
  return runs;
};

const talk = (base: string, suffix = "", when?: DayTalkWhen): DayTalk => ({
  key: `${base}${suffix}`,
  base,
  when,
});

const today = (
  day: Day,
  yesterday: Day | undefined,
  next: Day[],
  hour: number,
): DayTalk => {
  const c = codes(day);
  const [d1, d2] = next;
  const longAhead = !!d1 && !!d2 && isWetDay(d1) && isWetDay(d2);
  const wetYesterday = !!yesterday && isWetDay(yesterday);
  const windNow = hoursOf(hour, Math.min(hour + 3, DAY_END)).some((h) =>
    strongAt(day, h),
  );
  const windFirst = hoursOf(hour, DAY_END).find((h) => strongAt(day, h));

  const runs = wetRuns(day, hour);
  if (runs.length) {
    const wet = runs
      .flatMap((r) => hoursOf(r.from, r.to))
      .filter((h) => wetKind(c[h]));
    const thunder = wet.find((h) => wetKind(c[h]) === "thunder");
    if (thunder !== undefined)
      return talk("thunder", "", whenOf(thunder, hour));
    if (wet.some((h) => wetKind(c[h]) === "ice")) return talk("ice");
    const kind =
      wet.filter((h) => wetKind(c[h]) === "snow").length * 2 >= wet.length
        ? "snow"
        : "rain";
    const windy = windFirst !== undefined;

    if (runs.length >= 2) {
      return talk(
        `${kind}_showers`,
        longAhead ? "_cont" : windy ? "_wind" : "",
      );
    }
    const run = runs[0];
    if (run.from <= hour && run.to >= DAY_END - 1) {
      const all = `${kind}_${hour >= EVENING ? "eve" : "all"}`;
      if (longAhead) return talk(all, "_cont");
      if (wetYesterday && d1 && !isWetDay(d1)) return talk(all, "_end");
      if (wetYesterday) return talk(all, "_streak");
      return talk(all, windy ? "_wind" : "");
    }
    if (run.from <= hour) {
      const when = whenOf(run.to + 1, hour);
      if (windy && windFirst! <= run.to)
        return talk(`${kind}_ends`, "_wind", when);
      if (d1 && isWetDay(d1)) return talk(`${kind}_ends`, "_cont", when);
      if (wetYesterday) return talk(`${kind}_ends`, "_end", when);
      return talk(`${kind}_ends`, "", when);
    }
    const when = whenOf(run.from, hour);
    if (longAhead) return talk(`${kind}_later`, "_cont", when);
    return talk(`${kind}_later`, windy ? "_wind" : "", when);
  }

  if (d1 && isWetDay(d1)) {
    const longRain = !!d2 && isWetDay(d2);
    if (hoursOf(DAY_START, hour - 1).some((h) => wetKind(c[h])))
      return talk("pause", longRain ? "_long" : "");
    if (longRain) return talk("returns", "_long");
    return talk("returns", windNow ? "_wind" : "");
  }

  const lit = litHours(day, hour);
  const sunny = share(day, lit, isSunnyCode) >= 0.6;
  const recentRain =
    hoursOf(Math.max(DAY_START, hour - RECENT_HOURS), hour - 1).some((h) =>
      wetKind(c[h]),
    ) || wetYesterday;
  if (recentRain)
    return talk("dry_after", lit.length >= 2 && sunny ? "_sun" : "");

  if (lit.length < 2) return talk(windNow ? "wind" : "calm");
  if (windFirst !== undefined && windFirst >= hour + 2) {
    return talk("wind_later", "", whenOf(windFirst, hour));
  }
  if (sunny) {
    if (windNow) return talk("sun", "_wind");
    return talk(yesterday && isGreyDay(yesterday) ? "sun_after_grey" : "sun");
  }
  const clears = lit.find(
    (h, i) => i >= 1 && lit.slice(i).every((x) => isSunnyCode(c[x])),
  );
  if (clears !== undefined) return talk("clears", "", whenOf(clears, hour));
  if (share(day, lit, isGreyCode) >= 0.7) {
    if (windNow) return talk("grey", "_wind");
    if (yesterday && isGreyDay(yesterday) && d1 && isGreyDay(d1))
      return talk("grey_streak");
    return talk("grey");
  }
  return talk(windNow ? "wind" : "mixed");
};

const tomorrow = (day: Day, todayDay: Day, after?: Day): DayTalk => {
  const c = codes(day);
  const t = codes(todayDay);
  const wet = hoursOf(DAY_START, DAY_END).filter((h) => wetKind(c[h]));
  const windy = hoursOf(DAY_START, DAY_END).some((h) => strongAt(day, h));
  const wetEvening = hoursOf(EVENING, DAY_END).some((h) => wetKind(t[h]));
  const wetToday = isWetDay(todayDay) || wetEvening;
  if (wet.length >= WET_DAY_HOURS) {
    if (wet.filter((h) => wetKind(c[h]) === "snow").length * 2 >= wet.length)
      return talk("tm_snow");
    const longRain = !!after && isWetDay(after);
    if (wetToday) return talk("tm_rain_cont", longRain ? "_long" : "");
    if (longRain) return talk("tm_rain", "_long");
    return talk("tm_rain", windy ? "_wind" : "");
  }
  if (wetEvening) return talk("tm_dry_after");
  if (windy) return talk("tm_wind");
  if (isSunnyDay(day)) return talk("tm_sun");
  if (isGreyDay(day)) return talk("tm_grey");
  return talk("tm_dry");
};

export const buildDayTalk = (
  weather: WeatherForecastData,
  dayKey: string,
  hour: number,
): DayTalk | null => {
  const keys = Object.keys(weather).sort();
  const index = keys.indexOf(dayKey);
  const day = weather[dayKey];
  if (index < 0 || !day || !codes(day).length) return null;
  const yesterday = index > 0 ? weather[keys[index - 1]] : undefined;
  const next = keys.slice(index + 1).map((k) => weather[k]);

  if (hour >= TOMORROW_FROM_HOUR) {
    return next[0] ? tomorrow(next[0], day, next[1]) : null;
  }
  return today(day, yesterday, next, Math.max(hour, 0));
};

export const pickVariant = (seed: string, count = 2) => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % count) + 1;
};
