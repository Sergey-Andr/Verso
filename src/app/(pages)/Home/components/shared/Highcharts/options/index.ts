import { toH24 } from "@/app/(pages)/Home/components/shared/Highcharts/utils/toH24";
import { TFunction } from "i18next";
import { ChartMetricId, formatChartValue } from "@/metrics/registry";
import type { TemperatureMoment } from "@/utils/displayTemperature";

export type HighchartsOptionsProps = {
  customCategories: string[];
  seriesData: Array<
    number | { y: number; borderWidth?: number; borderColor?: string }
  >;
  tickInterval: number;
  chosenMetric: ChartMetricId;
  metricLabel?: string;
  isMobile: boolean;
  t: TFunction;
  overlaySeries?: {
    name: string;
    shortName?: string;
    data: number[];
  } | null;
  highlightRange?: { from: number; to: number } | null;
  categoryHours: number[];
  temperatureMomentAt?: (hour: number) => TemperatureMoment | undefined;
};

export const options = ({
  customCategories,
  seriesData,
  tickInterval,
  chosenMetric,
  metricLabel,
  isMobile,
  t,
  overlaySeries,
  highlightRange,
  categoryHours,
  temperatureMomentAt,
}: HighchartsOptionsProps) => {
  const valuesOnly = seriesData.map((p: any) =>
    typeof p === "number" ? p : (p?.y ?? 0),
  );

  const bandIndices: number[] = [];
  if (highlightRange) {
    categoryHours.forEach((hour, index) => {
      if (
        Number.isFinite(hour) &&
        hour >= highlightRange.from &&
        hour <= highlightRange.to
      ) {
        bandIndices.push(index);
      }
    });
  }

  const plotBands = bandIndices.length
    ? [
        {
          from: bandIndices[0] - 0.5,
          to: bandIndices[bandIndices.length - 1] + 0.5,
          color: "rgba(179,151,253,0.14)",
        },
      ]
    : [];
  return {
    chart: {
      height: 228,
      type: "column",
      backgroundColor: "transparent",
    },
    accessibility: {
      enabled: !isMobile,
      point: {
        valueDescriptionFormat: "{xDescription}, значення: {value}{unit}",
      },
      series: {
        descriptionFormat: isMobile
          ? "Цей графік показує {name} за 12 годин"
          : "Цей графік показує {name} за 24 години",
      },
    },
    plotOptions: {
      column: {
        borderWidth: 0,
        maxPointWidth: isMobile ? 16 : 20,
        pointPadding: 0.1,
        groupPadding: 0.1,
      },
      series: {
        borderRadius: 4,
        clip: false,
      },
      vector: {
        borderRadius: "50%",
      },
    },
    credits: { enabled: false },
    title: { text: "" },
    xAxis: {
      categories: customCategories,
      plotBands,
      labels: {
        style: {
          fontSize: isMobile ? 12 : 12.5,
          letterSpacing: "0.5px",
          color: "rgba(226,219,255,0.45)",
        },
        step: isMobile ? 2 : 1,
        rotation: 0,
        autoRotate: false,
        allowOverlap: false,
        formatter: function (this: any) {
          const h = parseInt(this.value, 10);
          return Number.isFinite(h) ? String(h).padStart(2, "0") : this.value;
        },
      },
    },
    yAxis: {
      visible: true,
      gridLineWidth: 1,
      gridLineColor: "rgba(179,151,253,0.14)",
      tickInterval,
      max: overlaySeries
        ? Math.ceil(Math.max(0, ...valuesOnly, ...overlaySeries.data) * 1.05)
        : Math.max(0, ...valuesOnly),
      labels: {
        style: { fontSize: 12, color: "rgba(226,219,255,0.45)" },
      },
      title: "",
    },
    legend: {
      enabled: Boolean(overlaySeries),
      align: "right",
      verticalAlign: "top",
      margin: 8,
      padding: 0,
      symbolRadius: 6,
      itemStyle: {
        color: "rgba(226,219,255,0.6)",
        fontSize: isMobile ? "12px" : "12px",
        fontWeight: "400",
      },
      itemHoverStyle: { color: "#FFFFFF" },
      itemHiddenStyle: {
        color: "#FFFFFF40",
        textDecoration: "line-through",
      },
    },
    tooltip: {
      followTouchMove: true,
      backgroundColor: "rgba(16, 12, 38, 0.94)",
      borderColor: "rgba(179, 151, 253, 0.35)",
      borderWidth: 1,
      borderRadius: 10,
      shadow: false,
      useHTML: true,
      style: {
        fontSize: isMobile ? 13 : 15,
        padding: "6px 10px",
        color: "#EDEBFF",
      },
      formatter: function (this: any) {
        const hour = parseInt(this.category, 10);
        const hourStr = `${String(Number.isFinite(hour) ? hour : 0).padStart(2, "0")}:00`;
        const idx = this.point?.index ?? this.index ?? -1;
        const pointHour = Number.isFinite(categoryHours[idx])
          ? categoryHours[idx]
          : hour;
        const moment = Number.isFinite(pointHour)
          ? temperatureMomentAt?.(pointHour)
          : undefined;
        const valueString = formatChartValue(chosenMetric, this.y, t, moment);
        let overlay = "";
        if (
          overlaySeries &&
          idx >= 0 &&
          Number.isFinite(overlaySeries.data[idx])
        ) {
          overlay = ` · ${overlaySeries.shortName ?? overlaySeries.name} ${formatChartValue(chosenMetric, overlaySeries.data[idx], t, moment)}`;
        }
        if (isMobile)
          return `<span style="color:rgba(237,235,255,0.65)">${hourStr}</span> · <b>${valueString}</b>${overlay}`;
        else return `<b>${valueString}</b>${overlay}`;
      },
    },
    series: [
      {
        name: metricLabel ?? chosenMetric,
        color: {
          linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
          stops: [
            [0, "#E85CD0"],
            [0.5, "#9A59D8"],
            [1, "#3E63C4"],
          ],
        },
        data: seriesData,
      },
      ...(overlaySeries
        ? [
            {
              type: "spline" as const,
              name: overlaySeries.name,
              data: overlaySeries.data,
              color: "rgba(240,235,255,0.7)",
              lineWidth: 2,
              dashStyle: "ShortDash" as const,
              marker: { enabled: false },
              enableMouseTracking: false,
              zIndex: 3,
            },
          ]
        : []),
    ],
  };
};
