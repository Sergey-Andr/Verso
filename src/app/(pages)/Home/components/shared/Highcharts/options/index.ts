import { toH24 } from "@/app/(pages)/Home/components/shared/Highcharts/utils/toH24";
import { pickNearestIndex } from "@/app/(pages)/Home/components/shared/Highcharts/utils/pickNearestIndex";
import { TFunction } from "i18next";
import { ChartMetricId, formatChartValue } from "@/metrics/registry";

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
  overlaySeries?: { name: string; data: number[] } | null;
  highlightRange?: { from: number; to: number } | null;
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
}: HighchartsOptionsProps) => {
  const valuesOnly = seriesData.map((p: any) =>
    typeof p === "number" ? p : (p?.y ?? 0),
  );

  const bandIndices: number[] = [];
  if (highlightRange) {
    customCategories.forEach((category, index) => {
      const hour = toH24(category);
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
          color: "rgba(255,255,255,0.07)",
        },
      ]
    : [];
  return {
    chart: {
      height: isMobile ? 228 : 285,
      type: "column",
      backgroundColor: "transparent",
    },
    accessibility: {
      enabled: true,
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
        pointRange: 8,
      },
      series: {
        borderRadius: "50%",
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
          fontSize: isMobile ? 14 : 16,
          letterSpacing: "0.5px",
          color: "#FFFFFF7F",
        },
        autoRotate: [-45],
        rotation: isMobile ? undefined : -45,
        allowOverlap: false,
      },
    },
    yAxis: {
      visible: true,
      gridLineWidth: 1,
      gridLineColor: "#FFFFFF7F",
      tickInterval,
      max: overlaySeries
        ? Math.ceil(Math.max(0, ...valuesOnly, ...overlaySeries.data) * 1.05)
        : Math.max(0, ...valuesOnly),
      labels: {
        style: { fontSize: 14, color: "#FFFFFF7F" },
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
        color: "#FFFFFF7F",
        fontSize: isMobile ? "12px" : "14px",
        fontWeight: "400",
      },
      itemHoverStyle: { color: "#FFFFFF" },
      itemHiddenStyle: {
        color: "#FFFFFF40",
        textDecoration: "line-through",
      },
    },
    tooltip: {
      backgroundColor: "oklch(0.6512 0.350 280.29 / 80%)",
      borderColor: "oklch(0.742 0.1459 295.25)",
      borderWidth: 1,
      borderRadius: 8,
      style: {
        fontSize: isMobile ? 14 : 16,
        padding: "8px 12px",
        color: "#fff",
      },
      formatter: function (this: any) {
        const valueString = formatChartValue(chosenMetric, this.y, t);
        return `${
          isMobile ? `${parseInt(this.category, 10).toString()}: ` : ""
        }<b>${valueString}</b>`;
      },
    },
    series: [
      {
        name: metricLabel ?? chosenMetric,
        pointWidth: isMobile ? 12 : 18,
        color: {
          linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
          stops: [
            [0.05, "#A83F9CFF"],
            [0.35, "#A242A7FF"],
            [0.8, "#2D478EFF"],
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
              color: "rgba(255,255,255,0.55)",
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
