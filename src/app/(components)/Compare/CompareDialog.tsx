"use client";
import React, { useCallback, useEffect, useState } from "react";
import cx from "clsx";
import { useTranslation } from "react-i18next";
import { toLanguage } from "@/constants/i18n";
import BodyPortal from "@/app/(components)/BodyPortal";
import CategoryIcon from "@/app/(components)/MyCities/CategoryIcon";
import { StoredCity } from "@/app/(components)/MyCities/types";
import { cityKey } from "@/app/(components)/MyCities/utils/sameCity";
import {
  compareImageUrl,
  useCompareImage,
} from "@/app/(components)/Compare/useCompareImage";
import {
  COMPARE_VIEW_SCALE,
  CompareFrame,
  compareFrame,
} from "@/app/(components)/Compare/frame";

type CompareDialogProps = {
  open: boolean;
  here: StoredCity | null;
  options: StoredCity[];
  selected: StoredCity | null;
  onSelect: (city: StoredCity) => void;
  onClose: () => void;
  variant?: "desktop" | "mobile";
};

const CLOSE_MS = 300;

const PANEL_COMFORTABLE_REM = 100;
const PANEL_VIEWPORT_LIMIT = "92vw";
const PANEL_CHROME_REM = 17;
const PANEL_PADDING_REM = 3;

const panelWidth = ({ width, height }: CompareFrame): string =>
  [
    `${PANEL_COMFORTABLE_REM}rem`,
    PANEL_VIEWPORT_LIMIT,
    `(100svh - ${PANEL_CHROME_REM}rem) * ${(width / height).toFixed(3)} + ${PANEL_PADDING_REM}rem`,
  ].join(", ");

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
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);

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

  const captionOf = (city: StoredCity): string =>
    city.role
      ? city.role.caption || t(`sidebar.role.category.${city.role.category}`)
      : (city.country ?? "");

  const vertical = variant === "mobile";
  const frame = compareFrame(vertical);
  const points =
    here && selected
      ? {
          left: { city: here, caption: "" },
          right: { city: selected, caption: captionOf(selected) },
          language: toLanguage(i18n.language),
          vertical,
        }
      : null;

  const url = points
    ? compareImageUrl({ ...points, scale: vertical ? 1 : COMPARE_VIEW_SCALE })
    : null;
  const exportUrl = points ? compareImageUrl(points) : null;

  const image = useCompareImage(url, exportUrl, vertical);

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
          style={{ width: `min(${panelWidth(frame)})` }}
          className={cx(
            "relative my-auto overflow-hidden rounded-3xl border p-5 text-white [transition:opacity_var(--tr),scale_var(--tr),translate_var(--tr)] sm:p-6",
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

          {!url ? (
            <p className="py-8 text-center text-sm text-white/55">
              {t("compare.empty")}
            </p>
          ) : (
            <>
              <div
                className={cx(
                  "relative w-full overflow-hidden rounded-2xl border",
                  skin.surface,
                )}
                style={{ aspectRatio: `${frame.width} / ${frame.height}` }}
              >
                {!image.ready && !image.failed && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="loader" aria-label={t("a11y.loading")} />
                  </div>
                )}

                {image.failed ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center">
                    <p className="text-sm text-white/60">
                      {t("compare.failed")}
                    </p>
                    <button
                      type="button"
                      onClick={image.retry}
                      className="text-soft-purple cursor-pointer text-sm font-semibold hover:text-white"
                    >
                      {t("compare.retry")}
                    </button>
                  </div>
                ) : (
                  <img
                    key={url}
                    src={url}
                    alt={t("compare.aria_scene")}
                    onLoad={image.onLoad}
                    onError={image.onError}
                    className={cx(
                      "h-full w-full object-cover [transition:var(--tr)]",
                      image.ready ? "opacity-100" : "opacity-0",
                    )}
                  />
                )}
              </div>

              <button
                type="button"
                onClick={image.takeAway}
                disabled={!image.ready || image.state === "busy"}
                className={cx(
                  "mt-4 w-full cursor-pointer rounded-2xl border px-4 py-3 text-sm font-semibold [transition:var(--tr)]",
                  skin.chip,
                  !image.ready || image.state === "busy"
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
