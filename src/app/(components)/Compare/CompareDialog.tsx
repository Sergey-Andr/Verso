"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import cx from "clsx";
import { useTranslation } from "react-i18next";
import { toLanguage } from "@/constants/i18n";
import BodyPortal from "@/app/(components)/BodyPortal";
import CategoryIcon from "@/app/(components)/MyCities/CategoryIcon";
import { StoredCity } from "@/app/(components)/MyCities/types";
import { cityKey } from "@/app/(components)/MyCities/utils/sameCity";
import ComparePair, {
  COMPARE_SKIN,
} from "@/app/(components)/Compare/ComparePair";
import { useComparePair } from "@/app/(components)/Compare/useComparePair";
import {
  compareImageUrl,
  useCompareImage,
} from "@/app/(components)/Compare/useCompareImage";
import { clampCaption } from "@/app/(components)/Compare/utils/compareText";
import {
  buildInvite,
  invitePath,
} from "@/app/(components)/Invite/inviteLink";
import { useInviteLink } from "@/app/(components)/Invite/useInviteLink";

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
  const skin = COMPARE_SKIN[variant];
  const compact = variant === "mobile";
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

  const pair = useComparePair(here, selected, open, compact);
  const { sides } = pair;

  const captionOf = (city: StoredCity): string =>
    clampCaption(
      city.role
        ? city.role.caption || t(`sidebar.role.category.${city.role.category}`)
        : (city.country ?? ""),
    );

  const prefersShare = compact;
  const points =
    here && selected
      ? {
          left: { city: here, caption: "", weather: sides.left.weather },
          right: {
            city: selected,
            caption: captionOf(selected),
            weather: sides.right.weather,
          },
          language: toLanguage(i18n.language),
        }
      : null;

  const language = toLanguage(i18n.language);
  const selectedCaption = selected ? captionOf(selected) : "";
  const inviteUrl = useMemo(() => {
    if (!here || !selected || typeof window === "undefined") return null;
    const invite = buildInvite(here, selected, selectedCaption);
    return invite
      ? `${window.location.origin}${invitePath(invite, language)}`
      : null;
  }, [here, selected, selectedCaption, language]);

  const exportUrl = points ? compareImageUrl(points) : null;
  const image = useCompareImage(exportUrl, prefersShare, inviteUrl);
  const link = useInviteLink(inviteUrl, prefersShare);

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
              <ComparePair
                left={here}
                right={selected}
                leftCaption={t("compare.me")}
                rightCaption={captionOf(selected)}
                pair={pair}
                compact={compact}
                surface={skin.surface}
              />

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
                    : prefersShare
                      ? t("compare.share")
                      : t("compare.copy")}
              </button>

              <button
                type="button"
                onClick={link.takeAway}
                disabled={!inviteUrl || link.state === "busy"}
                className={cx(
                  "mt-2 w-full cursor-pointer rounded-2xl border px-4 py-2.5 text-[13px] text-white/75 [transition:var(--tr)]",
                  skin.chip,
                  !inviteUrl || link.state === "busy"
                    ? "cursor-default opacity-50"
                    : "hover:border-white/50 hover:text-white",
                )}
              >
                {link.state === "copied"
                  ? t("compare.link_copied")
                  : link.state === "failed"
                    ? t("compare.link_failed")
                    : prefersShare
                      ? t("compare.share_link")
                      : t("compare.copy_link")}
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
