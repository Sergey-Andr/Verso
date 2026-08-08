"use client";
import React from "react";
import Image from "next/image";
import cx from "clsx";
import { useTranslation } from "react-i18next";
import { getDetailedIconName } from "@/utils/getWeatherIcon";
import { PairDifference } from "@/app/(components)/CityPair/utils/pairModel";

type PairSideProps = {
  label: string;
  caption?: string;
  weatherCode: number;
  temperature: number;
  isNight: boolean;
  difference?: PairDifference;
};

const differenceTone: Record<PairDifference["direction"], string> = {
  warmer: "border-[#f5a34f]/45 bg-[#f5a34f]/10 text-[#f7b56b]",
  colder: "border-[#5ab4f0]/40 bg-[#5ab4f0]/10 text-[#7cc5f5]",
  same: "border-white/25 bg-white/8 text-white/70",
};

const PairSide = ({
  label,
  caption,
  weatherCode,
  temperature,
  isNight,
  difference,
}: PairSideProps) => {
  const { t } = useTranslation();
  const icon = getDetailedIconName(weatherCode, isNight);

  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <span className="relative h-12 w-12 shrink-0">
        <Image
          src={`/weather/${icon.code}.png`}
          alt=""
          aria-hidden
          width={48}
          height={48}
          className="h-12 w-12 object-contain"
        />
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-baseline gap-1.5">
          <span className="truncate text-sm text-white/60">{label}</span>
          {caption && (
            <span className="text-soft-purple shrink-0 truncate text-xs">
              · {caption}
            </span>
          )}
        </span>

        <span className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-3xl leading-none font-bold">
            {Math.floor(temperature)}°
          </span>
          <span className="truncate text-sm text-white/70">
            {t(`weather.${weatherCode}.description`)}
          </span>
          {difference && (
            <span
              className={cx(
                "shrink-0 rounded-full border px-2 py-0.5 text-[13px] leading-none font-semibold",
                differenceTone[difference.direction],
              )}
            >
              {t(`pair.difference_${difference.direction}`, {
                degrees: difference.degrees,
              })}
            </span>
          )}
        </span>
      </span>
    </div>
  );
};

export default PairSide;
