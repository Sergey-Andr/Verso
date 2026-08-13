"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import cx from "clsx";
import { useTranslation } from "react-i18next";
import { toLanguage } from "@/constants/i18n";
import BodyPortal from "@/app/(components)/BodyPortal";
import CategoryIcon from "@/app/(components)/MyCities/CategoryIcon";
import { StoredCity } from "@/app/(components)/MyCities/types";
import { cityKey } from "@/app/(components)/MyCities/utils/sameCity";
import ComparePanel, {
  PanelWeather,
} from "@/app/(components)/Compare/ComparePanel";
import {
  compareImageUrl,
  useCompareImage,
} from "@/app/(components)/Compare/useCompareImage";
import {
  COMPARE_GAP_PX,
  resolveBackdrop,
  sharesOneSky,
} from "@/app/(components)/Compare/backdrop";
import {
  pickActivity,
  pickHero,
  temperatureDelta,
  SideFacts,
} from "@/app/(components)/Compare/utils/compareModel";
import { fetchDetailedSummary } from "@/services/forecast";
import { resolveIsNight } from "@/utils/dayNight";

type CompareDialogProps = {
  open: boolean;
  here: StoredCity | null;
  options: StoredCity[];
  selected: StoredCity | null;
  onSelect: (city: StoredCity) => void;
  onClose: () => void;
  variant?: "desktop" | "mobile";
};

type SideState = {
  weather: PanelWeather | null;
  failed: boolean;
};

const CLOSE_MS = 300;
const EMPTY_SIDE: SideState = { weather: null, failed: false };

const SKIN = {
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

const facts = (side: SideState): SideFacts | null =>
  side.weather
    ? {
        weatherCode: side.weather.weatherCode,
        temperature: side.weather.temperature,
        windSpeed: side.weather.windSpeed,
        isNight: side.weather.isNight,
      }
    : null;

const CompareDialog = ({
  open,
  here,
  options,
  selected,
  onSelect,
  onClose,
  variant = "desktop",
}: CompareDialogProps) => {
  const { t, i18n } = useTranslation();
  const skin = SKIN[variant];
  const compact = variant === "mobile";
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const [sides, setSides] = useState<{ left: SideState; right: SideState }>({
    left: EMPTY_SIDE,
    right: EMPTY_SIDE,
  });

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    setShown(false);
    const timer = setTimeout(() => setMounted(false), CLOSE_MS);
    return () => clearTimeout(timer);
  }, [open]);

  const revealPanel = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    node.getBoundingClientRect();
    setShown(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !here || !selected) return;

    let cancelled = false;
    setSides({ left: EMPTY_SIDE, right: EMPTY_SIDE });

    const load = async (city: StoredCity, key: "left" | "right") => {
      try {
        const summary = await fetchDetailedSummary({
          lat: city.lat,
          lon: city.lon,
          city: city.cityLabel,
        });
        if (cancelled) return;
        setSides((prev) => ({
          ...prev,
          [key]: {
            failed: false,
            weather: {
              temperature: summary.temperature,
              weatherCode: summary.weatherCode,
              windSpeed: Number(summary.windSpeed) || 0,
              isNight: resolveIsNight({
                lat: city.lat,
                lon: city.lon,
                timezone: summary.timezone,
                utcOffsetSeconds: summary.utcOffsetSeconds,
              }),
            },
          },
        }));
      } catch {
        if (cancelled) return;
        setSides((prev) => ({
          ...prev,
          [key]: { weather: null, failed: true },
        }));
      }
    };

    load(here, "left");
    load(selected, "right");

    return () => {
      cancelled = true;
    };
  }, [open, here, selected]);

  const captionOf = (city: StoredCity): string =>
    city.role
      ? city.role.caption || t(`sidebar.role.category.${city.role.category}`)
      : (city.country ?? "");

  const vertical = compact;
  const points =
    here && selected
      ? {
          left: { city: here, caption: "" },
          right: { city: selected, caption: captionOf(selected) },
          language: toLanguage(i18n.language),
          vertical,
        }
      : null;

  const exportUrl = points ? compareImageUrl(points) : null;
  const image = useCompareImage(exportUrl, vertical);

  const oneSky = useMemo(() => {
    const left = sides.left.weather;
    const right = sides.right.weather;
    if (compact || !left || !right) return false;
    return sharesOneSky(
      resolveBackdrop(left.weatherCode, left.isNight),
      resolveBackdrop(right.weatherCode, right.isNight),
    );
  }, [sides, compact]);

  const delta = useMemo(() => {
    const left = facts(sides.left);
    const right = facts(sides.right);
    return left && right ? temperatureDelta(left, right) : null;
  }, [sides]);

  const verdict = useMemo(() => {
    const left = facts(sides.left);
    const right = facts(sides.right);
    if (!left || !right || !here || !selected) return "";

    const name = (side: "left" | "right") =>
      side === "left" ? here.cityLabel : selected.cityLabel;
    const hero = pickHero(left, right);

    if (hero.kind === "storm") {
      return t("compare.hero_storm", { name: name(hero.side) });
    }

    const winner =
      hero.kind === "precipitation"
        ? hero.dry
        : hero.kind === "temperature"
          ? hero.warm
          : hero.kind === "daynight"
            ? hero.day
            : null;

    const line =
      hero.kind === "precipitation"
        ? t("compare.hero_dry", { name: name(hero.dry) })
        : hero.kind === "temperature"
          ? t("compare.hero_warmer", {
              degrees: hero.degrees,
              name: name(hero.warm),
            })
          : hero.kind === "daynight"
            ? t("compare.hero_night", {
                night: name(hero.night),
                day: name(hero.day),
              })
            : t("compare.hero_same");

    const activity = pickActivity(left, right);
    const suggestion = activity
      ? activity.side === winner
        ? t(`compare.hero_${activity.kind}_same`)
        : t(`compare.hero_${activity.kind}`, { name: name(activity.side) })
      : "";

    return [line, suggestion].filter(Boolean).join(" ");
  }, [sides, here, selected, t]);

  if (!mounted) return null;

  return (
    <BodyPortal>
      <div
        className={cx(
          "fixed inset-0 z-[130] flex items-center justify-center overflow-y-auto bg-black/15 p-4 backdrop-blur-xs [transition:var(--tr)]",
          shown ? "opacity-100" : "opacity-0",
        )}
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div
          ref={revealPanel}
          role="dialog"
          aria-modal="true"
          aria-label={t("compare.title")}
          className={cx(
            "relative my-auto w-full max-w-4xl overflow-hidden rounded-3xl border p-5 text-white [transition:opacity_var(--tr),scale_var(--tr),translate_var(--tr)] sm:p-6",
            skin.panel,
            shown
              ? "[translate:0_0] [scale:1] opacity-100"
              : "[translate:0_24px] [scale:0.98] opacity-0",
          )}
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <p className="text-base font-bold">{t("compare.title")}</p>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("header.settings.aria_close")}
              className={cx(
                "flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border text-white/60 [transition:var(--tr)] hover:text-white",
                skin.chip,
              )}
            >
              ✕
            </button>
          </div>

          {!points || !here || !selected ? (
            <p className="py-8 text-center text-sm text-white/55">
              {t("compare.empty")}
            </p>
          ) : (
            <>
              <div
                aria-label={t("compare.aria_scene")}
                className={cx(
                  "relative grid",
                  compact ? "grid-cols-1" : "grid-cols-2",
                )}
                style={{ gap: COMPARE_GAP_PX }}
              >
                <ComparePanel
                  city={here}
                  caption={t("compare.me")}
                  weather={sides.left.weather}
                  failed={sides.left.failed}
                  mirrored={false}
                  compact={compact}
                  span={oneSky ? "left" : null}
                />
                <ComparePanel
                  city={selected}
                  caption={captionOf(selected)}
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
                  skin.surface,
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

              <button
                type="button"
                onClick={image.takeAway}
                disabled={image.state === "busy"}
                className={cx(
                  "mt-4 w-full cursor-pointer rounded-2xl border px-4 py-3 text-sm font-semibold [transition:var(--tr)]",
                  skin.chip,
                  image.state === "busy"
                    ? "cursor-default opacity-50"
                    : "hover:border-white/50 hover:text-white",
                )}
              >
                {image.state === "copied"
                  ? t("compare.copied")
                  : image.state === "failed"
                    ? t("compare.failed")
                    : vertical
                      ? t("compare.share")
                      : t("compare.copy")}
              </button>
            </>
          )}

          {options.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 text-xs tracking-[0.12em] text-white/45 uppercase">
                {t("compare.with_label")}
              </p>
              <ul className="flex flex-wrap gap-2">
                {options.map((city) => {
                  const active =
                    selected && cityKey(city) === cityKey(selected);
                  return (
                    <li key={cityKey(city)}>
                      <button
                        type="button"
                        onClick={() => onSelect(city)}
                        className={cx(
                          "flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] [transition:var(--tr)]",
                          skin.chip,
                          active
                            ? "border-[rgba(179,151,253,.6)] text-white"
                            : "text-white/65 hover:text-white",
                        )}
                      >
                        {city.role && (
                          <CategoryIcon
                            category={city.role.category}
                            className="h-3 w-3 shrink-0"
                          />
                        )}
                        <span className="max-w-40 truncate">
                          {city.cityLabel}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </div>
    </BodyPortal>
  );
};

export default CompareDialog;
