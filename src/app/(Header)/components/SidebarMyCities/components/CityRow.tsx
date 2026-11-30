"use client";
import React, { useCallback, useRef, useState } from "react";
import { shownCityTemperature } from "@/app/(components)/MyCities/utils/cityWeather";
import Image from "next/image";
import cx from "clsx";
import { useTranslation } from "react-i18next";
import CategoryIcon, {
  HomeIcon,
} from "@/app/(components)/MyCities/CategoryIcon";
import RowMenu from "@/app/(components)/MyCities/RowMenu";
import { CityWeather, StoredCity } from "@/app/(components)/MyCities/types";
import { canBeHome } from "@/app/(components)/MyCities/utils/roles";
import { getDetailedIconName } from "@/utils/getWeatherIcon";

type CityRowProps = {
  city: StoredCity;
  weather?: CityWeather;
  isActive: boolean;
  onOpen: () => void;
  onEditRole: () => void;
  onCompare: () => void;
  onCompareWith: () => void;
  onDelete: () => void;
};

const secondLineClass = "mt-0.5 block text-[11px] leading-3.5";

const CityRow = ({
  city,
  weather,
  isActive,
  onOpen,
  onEditRole,
  onCompare,
  onCompareWith,
  onDelete,
}: CityRowProps) => {
  const { t } = useTranslation();
  const boxRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [shift, setShift] = useState(0);

  const measure = useCallback(() => {
    const box = boxRef.current;
    const text = textRef.current;
    if (!box || !text) return;

    const overflow = box.clientWidth - text.scrollWidth;
    setShift(overflow < -2 ? overflow : 0);
  }, []);

  const ready = weather?.status === "ready" ? weather : null;
  const icon = ready
    ? getDetailedIconName(ready.weatherCode, ready.isNight)
    : null;

  const roleText = city.role
    ? city.role.caption || t(`sidebar.role.category.${city.role.category}`)
    : null;

  return (
    <li className="group relative" onMouseEnter={measure}>
      <div
        className={cx(
          "relative flex w-full items-center gap-2.5 rounded-2xl border border-transparent px-2.5 py-2 [transition:var(--tr)]",
          isActive ? "" : "hover:bg-white/5",
          !city.role &&
            "lg:group-hover:border-dashed lg:group-hover:border-[rgba(179,151,253,.35)]",
        )}
      >
        <button
          type="button"
          onClick={onOpen}
          aria-label={city.cityLabel}
          className="absolute inset-0 z-0 cursor-pointer rounded-2xl"
        />

        <span className="pointer-events-none relative z-10 h-7 w-7 shrink-0">
          {icon && (
            <>
              <Image
                src={`/weather/${icon.code}.png`}
                alt=""
                aria-hidden
                width={28}
                height={28}
                className="relative z-10 h-7 w-7 object-contain"
              />
              {icon.sun && (
                <Image
                  src={`/weather/${ready?.isNight ? "0.night" : "0"}.png`}
                  alt=""
                  aria-hidden
                  width={16}
                  height={16}
                  loading="lazy"
                  className="absolute -top-1 right-0 z-0 h-auto w-3.5 -rotate-15"
                />
              )}
            </>
          )}
        </span>

        <span className="pointer-events-none relative z-10 min-w-0 flex-1">
          <span className="flex items-center gap-1">
            <span ref={boxRef} className="min-w-0 overflow-hidden">
              <span
                ref={textRef}
                style={
                  shift
                    ? ({ "--row-shift": `${shift}px` } as React.CSSProperties)
                    : undefined
                }
                className={cx(
                  "block w-max max-w-full truncate text-sm leading-4",
                  shift &&
                    "lg:group-hover:max-w-none lg:group-hover:animate-[rowMarquee_7s_ease-in-out_infinite]",
                )}
              >
                {city.cityLabel}
              </span>
            </span>
            {city.isHome && (
              <HomeIcon className="text-soft-purple h-3 w-3 shrink-0" />
            )}
          </span>

          {city.role ? (
            <button
              type="button"
              onClick={onEditRole}
              className={cx(
                secondLineClass,
                "pointer-events-auto flex max-w-full cursor-pointer items-center gap-1 text-white/60 [transition:var(--tr)] hover:text-white",
              )}
            >
              <CategoryIcon
                category={city.role.category}
                className="h-3 w-3 shrink-0"
              />
              <span className="truncate">{roleText}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onEditRole}
                className={cx(
                  secondLineClass,
                  "text-soft-purple pointer-events-auto cursor-pointer truncate text-left lg:hidden lg:group-hover:block",
                )}
              >
                + {t("sidebar.role.add")}
              </button>
              {city.country && (
                <span
                  className={cx(
                    secondLineClass,
                    "hidden truncate text-white/50 lg:block lg:group-hover:hidden",
                  )}
                >
                  {city.country}
                </span>
              )}
            </>
          )}
        </span>

        <span className="pointer-events-none relative z-10 pr-1 text-base leading-none font-semibold whitespace-nowrap">
          {ready ? `${shownCityTemperature(city, ready)}°` : ""}
        </span>

        {isActive && (
          <span
            aria-hidden
            className="v-row-active absolute inset-0 rounded-2xl border border-transparent"
          />
        )}
      </div>

      <RowMenu
        canBeCompared={canBeHome(city) && !city.isHome}
        onEditRole={onEditRole}
        onCompare={onCompare}
        onCompareWith={onCompareWith}
        onDelete={onDelete}
      />
    </li>
  );
};

export default CityRow;
