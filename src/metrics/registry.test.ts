import { describe, expect, it } from "vitest";
import type { TFunction } from "i18next";
import type { DailyWeatherForecastData } from "@/types/forecast";
import {
  buildMetricInsights,
  CHART_METRIC_IDS,
  METRICS_REGISTRY,
  METRIC_IDS,
} from "@/metrics/registry";
import uk from "@/locales/uk/translation.json";
import ru from "@/locales/ru/translation.json";
import en from "@/locales/en/translation.json";

const LOCALES = { uk, ru, en } as Record<string, Record<string, any>>;

const lookup = (dict: Record<string, any>, key: string): unknown =>
  key.split(".").reduce<any>((node, part) => node?.[part], dict);

describe("метрики графика", () => {
  it("ощущаемая температура не выбирается отдельной метрикой", () => {
    expect(CHART_METRIC_IDS).not.toContain("feelsLike");
    expect(METRIC_IDS).toContain("feelsLike");
  });

  it("ощущаемая идёт наложением на температуру и показывается всегда", () => {
    const overlay = METRICS_REGISTRY.temperature.chart?.overlay;
    expect(overlay?.field).toBe("feelsLike");
    expect(overlay?.labelKey).toBe("metrics.feels_like");
    expect(overlay?.minDelta ?? 0).toBe(0);
  });

  it("у ветра наложение подписано порывами, а не ощущаемой температурой", () => {
    const overlay = METRICS_REGISTRY.windSpeed.chart?.overlay;
    expect(overlay?.field).toBe("windGusts");
    expect(overlay?.labelKey).toBe("insights.gusts");
    expect(overlay?.shortLabelKey).toBeUndefined();
  });
});

describe("подробности по ветру", () => {
  const day = {
    date: "2026-06-21",
    windSpeed: Array.from({ length: 24 }, () => 7),
    windGusts: Array.from({ length: 24 }, () => 36),
    windDirection: Array.from({ length: 24 }, () => 342),
  } as unknown as DailyWeatherForecastData;

  const t = ((key: string) => key) as unknown as TFunction;

  it("направление названо стороной света, а не градусами", () => {
    const insights = buildMetricInsights("windSpeed", day, {
      t,
      hourIndex: 12,
      isToday: true,
    });
    const direction = insights.find((i) => i.key === "direction");

    expect(direction?.value).toBe("wind_direction_full.north");
    expect(direction?.value).not.toMatch(/\d/);
  });
});

describe("подписи метрик", () => {
  it("каждый ключ метрики и наложения переведён на три языка", () => {
    for (const id of METRIC_IDS) {
      const def = METRICS_REGISTRY[id];
      const keys = [
        def.labelKey,
        def.shortLabelKey,
        def.unitKey,
        def.chart?.overlay?.labelKey,
        def.chart?.overlay?.shortLabelKey,
      ].filter(Boolean) as string[];

      for (const [lng, dict] of Object.entries(LOCALES)) {
        for (const key of keys) {
          expect(lookup(dict, key), `${lng}: нет ${key} (метрика ${id})`).toBeTruthy();
        }
      }
    }
  });
});
