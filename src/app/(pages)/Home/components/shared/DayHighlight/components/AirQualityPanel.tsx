import { WeatherForecastData } from "@/types/forecast";

const WHO_AQG: Record<string, number> = {
  pm25: 15,
  pm10: 45,
  no2: 25,
  o3: 100,
};
const POLLEN_LABEL_KEYS: Record<string, string> = {
  alder: "insights.pollen_alder",
  birch: "insights.pollen_birch",
  grass: "insights.pollen_grass",
  mugwort: "insights.pollen_mugwort",
  ragweed: "insights.pollen_ragweed",
};
const POLLEN_HIGH = 50;

export function AirQualityPanel({
  day,
  hourIndex,
  t,
}: {
  day: WeatherForecastData[string];
  hourIndex: number;
  t: (key: string, options?: Record<string, unknown>) => string;
}) {
  const at = (arr?: number[]) => {
    if (!Array.isArray(arr) || !arr.length) return null;
    const v = arr[Math.min(hourIndex, arr.length - 1)];
    return Number.isFinite(v) ? Math.round(v) : null;
  };

  const items = [
    { key: "pm25", label: "PM2.5", value: at(day.pm25), aqg: WHO_AQG.pm25 },
    { key: "pm10", label: "PM10", value: at(day.pm10), aqg: WHO_AQG.pm10 },
    { key: "no2", label: "NO₂", value: at(day.no2), aqg: WHO_AQG.no2 },
    { key: "o3", label: "O₃", value: at(day.ozone), aqg: WHO_AQG.o3 },
  ];
  const withData = items.filter(
    (i): i is { key: string; label: string; value: number; aqg: number } =>
      i.value !== null,
  );
  const high = withData.filter((i) => i.value > i.aqg);

  let report: string;
  if (!withData.length) {
    report = t("air_report.no_data");
  } else if (!high.length) {
    report = t("air_report.all_ok", {
      pollutants: withData.map((i) => i.label).join(", "),
    });
  } else {
    report = t("air_report.some_high", {
      high: high.map((i) => i.label).join(", "),
      advice: t(`air_report.advice.${high[0].key}`),
    });
  }

  let pollenTop: { key: string; value: number } | null = null;
  for (const [k, arr] of Object.entries(day.pollen ?? {})) {
    const v = at(arr as number[] | undefined);
    if (v !== null && (pollenTop === null || v > pollenTop.value)) {
      pollenTop = { key: k, value: v };
    }
  }
  let pollenText: string | null = null;
  if (pollenTop && POLLEN_LABEL_KEYS[pollenTop.key]) {
    const type = t(POLLEN_LABEL_KEYS[pollenTop.key]).toLocaleLowerCase();
    pollenText =
      pollenTop.value >= POLLEN_HIGH
        ? t("air_report.pollen_high", { type })
        : t("air_report.pollen_ok", { type });
  }

  return (
    <div className="surface-card relative z-10 mb-4 rounded-3xl p-4">
      <div className="flex justify-between gap-2 border-b border-white/10 pb-3">
        {items.map((i) => (
          <div key={i.key} className="min-w-0 text-center">
            <p className="text-[11px] tracking-[0.1em] text-white/50 uppercase">
              {i.label}
            </p>
            <p
              className="mt-1 text-base font-semibold"
              style={
                i.value !== null && i.value > i.aqg
                  ? { color: "#f5a34f" }
                  : undefined
              }
            >
              {i.value !== null ? i.value : "—"}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[13px] leading-5 text-white/80">{report}</p>
      {pollenText && (
        <p className="mt-1.5 text-[13px] leading-5 text-white/65">
          {pollenText}
        </p>
      )}
    </div>
  );
}
