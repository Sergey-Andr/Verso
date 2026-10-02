import { isNightForDayAtHour } from "@/utils/dayNight";
import { DailyWeatherForecastData } from "@/types/forecast";

export type DaySegmentSource = Pick<
  DailyWeatherForecastData,
  "date" | "lat" | "lon" | "timezone" | "utcOffsetSeconds" | "hourlyWeatherCode"
>;

export type TimelineSegment = {
  from: number;
  to: number;
  glyph: GlyphKind;
  code: number;
};

export type GlyphKind =
  | "clear-day"
  | "clear-night"
  | "partly-day"
  | "partly-night"
  | "cloud"
  | "fog"
  | "rain"
  | "snow"
  | "thunder";

export const PRECIP_GLYPHS: readonly GlyphKind[] = ["rain", "snow", "thunder"];

export const codeToGlyph = (code: number, night: boolean): GlyphKind => {
  if (code === 0) return night ? "clear-night" : "clear-day";
  if (code === 1 || code === 2) return night ? "partly-night" : "partly-day";
  if (code === 3) return "cloud";
  if (code === 45 || code === 48) return "fog";
  if (code >= 71 && code <= 77) return "snow";
  if (code === 85 || code === 86) return "snow";
  if (code >= 95) return "thunder";
  if (code >= 51) return "rain";
  return "cloud";
};

const MAX_SEGMENTS = 6;

export const buildDaySegments = (
  day?: DaySegmentSource,
): TimelineSegment[] => {
  const codes = day?.hourlyWeatherCode;
  if (!day || !Array.isArray(codes) || !codes.length) return [];

  const raw: TimelineSegment[] = [];
  codes.slice(0, 24).forEach((value, hour) => {
    const code = Number(value);
    if (!Number.isFinite(code)) return;
    const night = isNightForDayAtHour(day, hour);
    const glyph = codeToGlyph(code, night);
    const last = raw[raw.length - 1];
    if (last && last.glyph === glyph && last.to === hour - 1) last.to = hour;
    else raw.push({ from: hour, to: hour, glyph, code });
  });

  const smoothed: TimelineSegment[] = [];
  raw.forEach((segment) => {
    const prev = smoothed[smoothed.length - 1];
    const length = segment.to - segment.from + 1;
    if (prev && (length < 2 || prev.glyph === segment.glyph)) {
      prev.to = segment.to;
    } else {
      smoothed.push({ ...segment });
    }
  });
  if (smoothed.length > 1 && smoothed[0].to - smoothed[0].from + 1 < 2) {
    smoothed[1].from = smoothed[0].from;
    smoothed.shift();
  }

  while (smoothed.length > MAX_SEGMENTS) {
    let shortest = 0;
    smoothed.forEach((s, i) => {
      if (s.to - s.from < smoothed[shortest].to - smoothed[shortest].from)
        shortest = i;
    });
    if (shortest === 0) {
      smoothed[1].from = smoothed[0].from;
      smoothed.shift();
    } else {
      smoothed[shortest - 1].to = smoothed[shortest].to;
      smoothed.splice(shortest, 1);
    }
  }

  return smoothed;
};

export const getDayDisplayCode = (
  day?: DaySegmentSource,
): number | null => {
  const segments = buildDaySegments(day);
  if (!segments.length) return null;
  return segments.reduce(
    (worst, s) => (s.code > worst ? s.code : worst),
    segments[0].code,
  );
};

export const findRepresentativeSegment = (
  segments: TimelineSegment[],
  dayCode?: number,
): number => {
  if (!segments.length) return -1;
  const len = (i: number) => segments[i].to - segments[i].from;
  const pickLongest = (indices: number[]) =>
    indices.reduce(
      (best, i) => (best === -1 || len(i) > len(best) ? i : best),
      -1,
    );

  if (Number.isFinite(dayCode)) {
    const code = Number(dayCode);
    const byCode = pickLongest(
      segments.flatMap((s, i) => (s.code === code ? [i] : [])),
    );
    if (byCode !== -1) return byCode;

    const glyphs = [codeToGlyph(code, false), codeToGlyph(code, true)];
    const byGlyph = pickLongest(
      segments.flatMap((s, i) => (glyphs.includes(s.glyph) ? [i] : [])),
    );
    if (byGlyph !== -1) return byGlyph;
  }

  return pickLongest(segments.map((_, i) => i));
};

export const getSegmentCodeAtHour = (
  day: DaySegmentSource | undefined,
  hour: number,
): number | null => {
  const segment = buildDaySegments(day).find(
    (s) => hour >= s.from && hour <= s.to,
  );
  if (segment) return segment.code;
  const raw = Number(day?.hourlyWeatherCode?.[hour]);
  return Number.isFinite(raw) ? raw : null;
};

