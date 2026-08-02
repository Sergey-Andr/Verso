import { describe, expect, it } from "vitest";
import { options } from "@/app/(pages)/Home/components/shared/Highcharts/options";
import type { TFunction } from "i18next";

const t = ((key: string) => key) as unknown as TFunction;

const build = (
  chosenMetric: "temperature" | "windSpeed",
  overlaySeries: { name: string; shortName?: string; data: number[] } | null,
) =>
  options({
    customCategories: ["12"],
    seriesData: [10],
    tickInterval: 5,
    chosenMetric,
    metricLabel: "metrics.temperature",
    isMobile: false,
    t,
    overlaySeries,
    categoryHours: [12],
  }) as any;

const tooltipAt = (opts: any, index: number, y: number): string =>
  opts.tooltip.formatter.call({ category: "12", y, point: { index } });

describe("тултип графика", () => {
  it("на температуре подписывает наложение сокращением ощущаемой", () => {
    const opts = build("temperature", {
      name: "metrics.feels_like",
      shortName: "highcharts.feels_short",
      data: [8],
    });

    const text = tooltipAt(opts, 0, 10);
    expect(text).toContain("highcharts.feels_short");
    expect(text).toContain("+8°");
  });

  it("на ветре подписывает наложение порывами, а не ощущаемой температурой", () => {
    const opts = build("windSpeed", { name: "insights.gusts", data: [17] });

    const text = tooltipAt(opts, 0, 9);
    expect(text).toContain("insights.gusts");
    expect(text).not.toContain("highcharts.feels_short");
  });

  it("без наложения тултип состоит из одного значения", () => {
    const opts = build("windSpeed", null);

    expect(tooltipAt(opts, 0, 9)).toBe("<b>9 measures.km</b>");
  });
});
