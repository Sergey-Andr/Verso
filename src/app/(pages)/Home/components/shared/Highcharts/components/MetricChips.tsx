"use client";
import React, { useEffect, useRef } from "react";
import cx from "clsx";
import { useTranslation } from "react-i18next";
import { MetricKey } from "@/app/(pages)/Home/components/shared/Highcharts/types";
import { METRICS } from "@/app/(pages)/Home/components/shared/Highcharts/constants";

type Props = {
  metrics: Record<MetricKey, { label: string }>;
  chosen: MetricKey;
  onSelect: (metric: MetricKey) => void;
};

const MetricChips = ({ metrics, chosen, onSelect }: Props) => {
  const { t } = useTranslation();
  const activeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({
      inline: "center",
      block: "nearest",
      behavior: "smooth",
    });
  }, [chosen]);

  return (
    <div
      role="radiogroup"
      aria-label={t("highcharts.label")}
      className="relative z-50 -mx-4 mt-4 mb-1 flex w-[calc(100%+2rem)] gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {METRICS.map((metric) => {
        const isActive = metric === chosen;
        return (
          <button
            key={metric}
            ref={isActive ? activeRef : undefined}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => onSelect(metric)}
            className={cx(
              "relative shrink-0 cursor-pointer rounded-full border px-3.5 py-2 text-sm whitespace-nowrap duration-200",
              isActive
                ? "bg-violet/20 border-white/40 text-white brightness-125 contrast-175"
                : "border-white/20 bg-white/5 text-white/60",
            )}
          >
            {metrics[metric].label}
          </button>
        );
      })}
    </div>
  );
};

export default MetricChips;
