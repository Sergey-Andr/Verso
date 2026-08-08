"use client";
import React, { useEffect, useState } from "react";
import cx from "clsx";
import { useTranslation } from "react-i18next";
import BodyPortal from "@/app/(components)/BodyPortal";
import CategoryIcon from "@/app/(Header)/components/SidebarMyCities/components/CategoryIcon";
import RolePreview from "@/app/(Header)/components/SidebarMyCities/components/RolePreview";
import {
  CityRole,
  ROLE_CATEGORIES,
  RoleCategory,
} from "@/app/(Header)/components/SidebarMyCities/types";
import { CAPTION_MAX_LENGTH } from "@/app/(Header)/components/SidebarMyCities/utils/roles";

type RoleDialogProps = {
  open: boolean;
  mode: "intro" | "edit";
  cityLabel: string;
  initialRole?: CityRole;
  onSave: (role: CityRole) => void;
  onClose: () => void;
};

const RoleDialog = ({
  open,
  mode,
  cityLabel,
  initialRole,
  onSave,
  onClose,
}: RoleDialogProps) => {
  const { t } = useTranslation();
  const [category, setCategory] = useState<RoleCategory | null>(null);
  const [caption, setCaption] = useState("");

  useEffect(() => {
    if (!open) return;
    setCategory(initialRole?.category ?? null);
    setCaption(initialRole?.caption ?? "");
  }, [open, initialRole]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const title = t(
    mode === "intro" ? "sidebar.role.intro_title" : "sidebar.role.title",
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
        className="fixed inset-0 z-[130] flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="w-[min(420px,100%)] rounded-3xl border border-[rgba(179,151,253,.3)] bg-[linear-gradient(180deg,#1b1548f0,#110d2df8)] p-6 text-white"
        >
          <div className="mb-1 flex items-start justify-between gap-3">
            <p className="text-base font-bold">{title}</p>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("header.settings.aria_close")}
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[rgba(179,151,253,.22)] bg-[rgba(10,8,29,.5)] text-white/60 [transition:var(--tr)] hover:border-[rgba(179,151,253,.44)] hover:text-white"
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
            cityLabel={cityLabel}
            category={category}
            categoryLabel={
              category ? t(`sidebar.role.category.${category}`) : ""
            }
            caption={caption}
            examples={examples}
          />

          <div
            role="group"
            aria-label={t("sidebar.role.title")}
            className="mb-5 grid grid-cols-2 gap-0.5 rounded-xl border border-[rgba(179,151,253,.2)] bg-[rgba(10,8,29,.55)] p-1 sm:grid-cols-4"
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
                <CategoryIcon category={value} className="h-3.5 w-3.5 shrink-0" />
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
            className="mb-5 w-full rounded-xl border border-[rgba(179,151,253,.22)] bg-[rgba(10,8,29,.5)] px-3 py-2.5 text-sm text-white outline-none [transition:var(--tr)] placeholder:text-white/30 focus:border-[rgba(179,151,253,.5)]"
          />

          <button
            type="button"
            onClick={submit}
            disabled={!category}
            className={cx(
              "w-full rounded-xl border px-3 py-2.5 text-sm font-bold [transition:var(--tr)]",
              category
                ? "cursor-pointer border-[rgba(179,151,253,.5)] bg-[linear-gradient(180deg,rgba(151,120,244,.34),rgba(108,84,178,.2))] text-white hover:shadow-[0_0_16px_rgba(139,92,246,.25)]"
                : "cursor-default border-[rgba(179,151,253,.14)] bg-[rgba(10,8,29,.4)] text-white/30",
            )}
          >
            {t("sidebar.role.save")}
          </button>
        </div>
      </div>
    </BodyPortal>
  );
};

export default RoleDialog;
