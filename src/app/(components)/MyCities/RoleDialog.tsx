"use client";
import React, { useEffect, useRef, useState } from "react";
import cx from "clsx";
import { useTranslation } from "react-i18next";
import BodyPortal from "@/app/(components)/BodyPortal";
import CategoryIcon from "@/app/(components)/MyCities/CategoryIcon";
import RolePreview from "@/app/(components)/MyCities/RolePreview";
import {
  CityRole,
  ROLE_CATEGORIES,
  RoleCategory,
} from "@/app/(components)/MyCities/types";
import { CAPTION_MAX_LENGTH } from "@/app/(components)/MyCities/utils/roles";

type RoleDialogProps = {
  open: boolean;
  mode: "intro" | "edit";
  cityLabel: string;
  initialRole?: CityRole;
  onSave: (role: CityRole) => void;
  onClose: () => void;
  variant?: "desktop" | "mobile";
};

const CLOSE_MS = 300;

const SKIN = {
  desktop: {
    panel:
      "border-[rgba(179,151,253,.3)] bg-[linear-gradient(180deg,#1b1548f0,#110d2df8)]",
    tint: "",
    surface: "border-[rgba(179,151,253,.2)] bg-[rgba(10,8,29,.55)]",
    field: "border-[rgba(179,151,253,.22)] bg-[rgba(10,8,29,.5)]",
    plate: "border-[rgba(179,151,253,.2)] bg-[rgba(10,8,29,.45)]",
    lamps: [
      "bg-neon-violet/25 absolute -top-4 left-8 h-16 w-44 rounded-full blur-[60px]",
      "bg-vivid-blue/30 absolute top-1/2 -right-6 h-36 w-20 -translate-y-1/2 rounded-full blur-[60px]",
      "bg-neon-violet/20 absolute -bottom-8 left-1/2 h-20 w-56 -translate-x-1/2 rounded-full blur-[60px]",
    ],
  },
  mobile: {
    panel: "bg-dark-indigo border-transparent",
    tint: "pointer-events-none absolute inset-0 rounded-3xl border border-white bg-[#48319D]/20 mix-blend-overlay",
    surface: "border-white/25 bg-white/5",
    field: "border-white/25 bg-white/5",
    plate: "border-white/25 bg-white/5",
    lamps: [
      "bg-soft-purple/10 absolute inset-0 h-full w-full blur-3xl",
      "bg-violet/30 absolute -top-8 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full blur-3xl brightness-125",
      "bg-violet/25 absolute -bottom-10 -right-6 h-40 w-40 rounded-full blur-3xl brightness-125",
    ],
  },
} as const;

const RoleDialog = ({
  open,
  mode,
  cityLabel,
  initialRole,
  onSave,
  onClose,
  variant = "desktop",
}: RoleDialogProps) => {
  const { t } = useTranslation();
  const skin = SKIN[variant];
  const [category, setCategory] = useState<RoleCategory | null>(null);
  const [caption, setCaption] = useState("");
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const closing = useRef({ mode, cityLabel });

  useEffect(() => {
    if (!open) return;
    setCategory(initialRole?.category ?? null);
    setCaption(initialRole?.caption ?? "");
    closing.current = { mode, cityLabel };
  }, [open, initialRole, mode, cityLabel]);

  useEffect(() => {
    if (open) {
      setMounted(true);
      let inner = 0;
      const outer = requestAnimationFrame(() => {
        inner = requestAnimationFrame(() => setShown(true));
      });
      return () => {
        cancelAnimationFrame(outer);
        cancelAnimationFrame(inner);
      };
    }

    setShown(false);
    const timer = setTimeout(() => setMounted(false), CLOSE_MS);
    return () => clearTimeout(timer);
  }, [open]);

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

  if (!mounted) return null;

  const view = open ? { mode, cityLabel } : closing.current;
  const title = t(
    view.mode === "intro" ? "sidebar.role.intro_title" : "sidebar.role.title",
  );
  const examples = [1, 2, 3, 4, 5].map((number) =>
    t(`sidebar.role.example_${number}`),
  );

  const submit = () => {
    if (!category) return;
    const trimmed = caption.trim();
    onSave(trimmed ? { category, caption: trimmed } : { category });
  };

  return (
    <BodyPortal>
      <div
        className={cx(
          "fixed inset-0 z-[130] flex items-center justify-center bg-black/15 p-4 backdrop-blur-xs [transition:var(--tr)]",
          shown ? "opacity-100" : "opacity-0",
        )}
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className={cx(
            "relative w-[min(420px,100%)] overflow-hidden rounded-3xl border p-6 text-white [transition:opacity_var(--tr),scale_var(--tr),translate_var(--tr)]",
            skin.panel,
            shown
              ? "[translate:0_0] [scale:1] opacity-100"
              : "[translate:0_24px] [scale:0.98] opacity-0",
          )}
        >
          {skin.tint && <span aria-hidden className={skin.tint} />}
          {skin.lamps.map((lamp) => (
            <span
              key={lamp}
              aria-hidden
              className={cx("pointer-events-none", lamp)}
            />
          ))}
          <div className="relative z-10">
            <div className="mb-1 flex items-start justify-between gap-3">
              <p className="text-base font-bold">{title}</p>
              <button
                type="button"
                onClick={onClose}
                aria-label={t("header.settings.aria_close")}
                className={cx(
                  "flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border text-white/60 [transition:var(--tr)] hover:text-white",
                  skin.field,
                )}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <p className="mb-5 text-xs text-white/45">
              {t("sidebar.role.intro_hint")}
            </p>

            <RolePreview
              cityLabel={view.cityLabel}
              category={category}
              categoryLabel={
                category ? t(`sidebar.role.category.${category}`) : ""
              }
              caption={caption}
              examples={examples}
              plateClassName={skin.plate}
            />

            <div
              role="group"
              aria-label={t("sidebar.role.title")}
              className={cx(
                "mb-5 grid grid-cols-2 gap-0.5 rounded-xl border p-1 sm:grid-cols-4",
                skin.surface,
              )}
            >
              {ROLE_CATEGORIES.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setCategory(value)}
                  aria-pressed={category === value}
                  className={cx(
                    "flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs [transition:var(--tr)]",
                    category === value
                      ? "bg-[linear-gradient(180deg,rgba(151,120,244,.34),rgba(108,84,178,.2))] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,.12)]"
                      : "text-white/60 hover:text-white",
                  )}
                >
                  <CategoryIcon
                    category={value}
                    className="h-3.5 w-3.5 shrink-0"
                  />
                  <span className="truncate">
                    {t(`sidebar.role.category.${value}`)}
                  </span>
                </button>
              ))}
            </div>

            <label className="mb-1 flex items-baseline justify-between text-xs text-white/45">
              <span>{t("sidebar.role.caption_label")}</span>
              <span>
                {caption.length}/{CAPTION_MAX_LENGTH}
              </span>
            </label>
            <input
              value={caption}
              maxLength={CAPTION_MAX_LENGTH}
              placeholder={t("sidebar.role.caption_placeholder")}
              onChange={(event) => setCaption(event.target.value)}
              className={cx(
                "mb-5 w-full rounded-xl border px-3 py-2.5 text-sm text-white outline-none [transition:var(--tr)] placeholder:text-white/40 focus:border-white/50",
                skin.field,
              )}
            />

            <button
              type="button"
              onClick={submit}
              disabled={!category}
              className={cx(
                "w-full rounded-xl border px-3 py-2.5 text-sm font-bold [transition:var(--tr)]",
                category
                  ? "cursor-pointer border-[rgba(179,151,253,.5)] bg-[linear-gradient(180deg,rgba(151,120,244,.34),rgba(108,84,178,.2))] text-white hover:shadow-[0_0_16px_rgba(139,92,246,.25)]"
                  : cx("cursor-default text-white/40", skin.field),
              )}
            >
              {t("sidebar.role.save")}
            </button>
          </div>
        </div>
      </div>
    </BodyPortal>
  );
};

export default RoleDialog;
