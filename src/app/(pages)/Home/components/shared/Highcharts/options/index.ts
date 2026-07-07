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
      height: isMobile ? 228 : 200,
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
          fontSize: isMobile ? 12 : 15,
          letterSpacing: "0.5px",
          color: "#FFFFFF7F",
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
      followTouchMove: true,
      backgroundColor: "rgba(48, 43, 76, 0.8)",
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
        const valueString = formatChartValue(chosenMetric, this.y, t);
        const idx = this.point?.index ?? this.index ?? -1;
        let feels = "";
        if (
          overlaySeries &&
          idx >= 0 &&
          Number.isFinite(overlaySeries.data[idx])
        ) {
          feels = ` · ${t("highcharts.feels_short")} ${formatChartValue(chosenMetric, overlaySeries.data[idx], t)}`;
        }
        if (isMobile)
          return `<span style="color:rgba(237,235,255,0.65)">${hourStr}</span> · <b>${valueString}</b>${feels}`;
        else return `<b>${valueString}</b>${feels}`;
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
