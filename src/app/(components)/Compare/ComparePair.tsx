"use client";
import React from "react";
import cx from "clsx";
import { useTranslation } from "react-i18next";
import { StoredCity } from "@/app/(components)/MyCities/types";
import ComparePanel from "@/app/(components)/Compare/ComparePanel";
import { COMPARE_GAP_PX } from "@/app/(components)/Compare/backdrop";
import { ComparePairState } from "@/app/(components)/Compare/useComparePair";

export const COMPARE_SKIN = {
  desktop: {
    panel:
      "border-[rgba(179,151,253,.3)] bg-[linear-gradient(180deg,#1b1548f0,#110d2df8)]",
    surface: "border-[rgba(179,151,253,.2)] bg-[rgba(10,8,29,.55)]",
    chip: "border-[rgba(179,151,253,.22)] bg-[rgba(10,8,29,.5)]",
  },
  mobile: {
    panel: "bg-dark-indigo border-transparent",
    surface: "border-white/25 bg-white/5",
    chip: "border-white/25 bg-white/5",
  },
} as const;

type ComparePairProps = {
  left: StoredCity;
  right: StoredCity;
  leftCaption: string;
  rightCaption: string;
  pair: ComparePairState;
  compact: boolean;
  surface: string;
};

const ComparePair = ({
  left,
  right,
  leftCaption,
  rightCaption,
  pair,
  compact,
  surface,
}: ComparePairProps) => {
  const { t } = useTranslation();
  const { sides, oneSky, delta, verdict } = pair;

  return (
    <>
      <div
        aria-label={t("compare.aria_scene")}
        className={cx("relative grid", compact ? "grid-cols-1" : "grid-cols-2")}
        style={{ gap: COMPARE_GAP_PX }}
      >
        <ComparePanel
          city={left}
          caption={leftCaption}
          weather={sides.left.weather}
          failed={sides.left.failed}
          mirrored={false}
          compact={compact}
          span={oneSky ? "left" : null}
        />
        <ComparePanel
          city={right}
          caption={rightCaption}
          weather={sides.right.weather}
          failed={sides.right.failed}
          mirrored={!compact}
          compact={compact}
          span={oneSky ? "right" : null}
        />

        {delta && (
          <span
            aria-hidden
            className={cx(
              "absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center rounded-full border-2 border-white/25 bg-[#0d0a22] px-3 py-1 text-sm font-bold",
              delta.warm === "right"
                ? "text-[#f7b56b]"
                : delta.warm === "left"
                  ? "text-[#7cc5f5]"
                  : "text-white/70",
            )}
          >
            {delta.warm
              ? `${delta.warm === "left" ? "←" : ""}${delta.degrees}°${delta.warm === "right" ? "→" : ""}`
              : "="}
          </span>
        )}
      </div>

      <div
        className={cx(
          "mt-3 flex min-h-14 items-center justify-center rounded-2xl border px-4 py-3 text-center",
          surface,
        )}
      >
        {verdict ? (
          <p className="text-sm font-medium text-white/85 sm:text-base">
            {verdict}
          </p>
        ) : (
          <span
            aria-hidden
            className="h-3 w-2/3 max-w-80 animate-pulse rounded-full bg-white/12"
          />
        )}
      </div>
    </>
  );
};

export default ComparePair;
