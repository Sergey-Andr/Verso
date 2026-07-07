"use client";
import React, {useEffect, useRef, useState} from "react";
import cx from "clsx";
import {useTranslation} from "react-i18next";
import {MetricKey} from "@/app/(pages)/Home/components/shared/Highcharts/types";
import {METRICS} from "@/app/(pages)/Home/components/shared/Highcharts/constants";

type Props = {
  metrics: Record<MetricKey, { label: string }>;
  chosen: MetricKey;
  onSelect: (metric: MetricKey) => void;
};

const MetricChips = ({ metrics, chosen, onSelect }: Props) => {
  const { t } = useTranslation();
  const activeRef = useRef<HTMLButtonElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const updateArrows = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    updateArrows();
    // Серия resize при скрытии адресной строки схлопывается в одно измерение
    // на кадр: updateArrows читает layout (scrollWidth/clientWidth), поэтому
    // без коалесинга каждый resize давал бы принудительный рефлоу.
    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(updateArrows);
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    const btn = activeRef.current;
    if (el && btn) {
      const btnRect = btn.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      const delta =
        btnRect.left - elRect.left - (el.clientWidth - btn.clientWidth) / 2;
      el.scrollBy({ left: delta, behavior: "smooth" });
    }
    const id = window.setTimeout(updateArrows, 400);
    return () => window.clearTimeout(id);
  }, [chosen]);

  const scrollByDir = (dir: number) =>
    scrollRef.current?.scrollBy({ left: dir * 150, behavior: "smooth" });

  return (
    <div className="relative z-50 -mx-4 mt-4 mb-1 w-[calc(100%+2rem)] min-w-0">
      <div
        ref={scrollRef}
        role="radiogroup"
        aria-label={t("highcharts.label")}
        onScroll={updateArrows}
        className={cx(
          "flex w-full touch-pan-x gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          canRight && canLeft
            ? "fadeBothEdges"
            : canLeft
              ? "fadeToLeft"
              : canRight
                ? "fadeToRight"
                : "",
        )}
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

      {canLeft && (
        <div className="pointer-events-none absolute top-0 bottom-0 left-0 flex w-16 items-center justify-start pl-1">
          <button
            type="button"
            aria-hidden
            tabIndex={-1}
            onClick={() => scrollByDir(-1)}
            className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full text-white/85 shadow-md duration-200"
          >
            <svg width={24} height={24} viewBox="0 0 24 24" fill="none">
              <path
                d="M15 6l-6 6 6 6"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      )}

      {canRight && (
        <div className="pointer-events-none absolute top-0 right-0 bottom-0 flex w-16 items-center justify-end pr-1">
          <button
            type="button"
            aria-hidden
            tabIndex={-1}
            onClick={() => scrollByDir(1)}
            className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full text-white/85 shadow-md duration-200"
          >
            <svg width={24} height={24} viewBox="0 0 24 24" fill="none">
              <path
                d="M9 6l6 6-6 6"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
};

export default MetricChips;
