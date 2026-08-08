"use client";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import BodyPortal from "@/app/(components)/BodyPortal";

const MENU_WIDTH = 184;
const GAP = 6;

type RowMenuProps = {
  canBeCompared: boolean;
  onEditRole: () => void;
  onCompare: () => void;
  onCompareWith: () => void;
  onDelete: () => void;
  triggerClassName?: string;
  variant?: "desktop" | "mobile";
};

const MENU_SKIN = {
  desktop:
    "border-[rgba(179,151,253,.3)] bg-[linear-gradient(180deg,#1b1548f5,#110d2dfa)]",
  mobile: "bg-dark-indigo border-white/40",
} as const;

const DEFAULT_TRIGGER =
  "absolute top-0 right-0 z-20 flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-white/45 opacity-70 [transition:var(--tr)] hover:text-white hover:opacity-100 focus-visible:opacity-100";

const itemClass =
  "flex w-full cursor-pointer items-center rounded-lg px-3 py-2 text-left text-[13px] leading-4 text-white/75 [transition:var(--tr)] hover:bg-white/10 hover:text-white";

const RowMenu = ({
  canBeCompared,
  onEditRole,
  onCompare,
  onCompareWith,
  onDelete,
  triggerClassName,
  variant = "desktop",
}: RowMenuProps) => {
  const { t } = useTranslation();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [anchor, setAnchor] = useState<{ top: number; left: number } | null>(
    null,
  );
  const [confirming, setConfirming] = useState(false);

  const close = () => {
    setAnchor(null);
    setConfirming(false);
  };

  useEffect(() => {
    if (!anchor) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [anchor]);

  const toggle = () => {
    if (anchor) return close();

    const box = triggerRef.current?.getBoundingClientRect();
    if (!box) return;

    setAnchor({
      top: box.bottom + GAP,
      left: Math.max(GAP, Math.min(box.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - GAP)),
    });
  };

  const run = (action: () => void) => {
    action();
    close();
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={t("sidebar.menu.aria")}
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        onClick={toggle}
        className={triggerClassName ?? DEFAULT_TRIGGER}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </button>

      {anchor && (
        <BodyPortal>
          <div className="fixed inset-0 z-[140]" onClick={close} />
          <div
            role="menu"
            style={{ top: anchor.top, left: anchor.left, width: MENU_WIDTH }}
            className={`fixed z-[141] rounded-2xl border p-1.5 text-white shadow-[0_12px_32px_rgba(5,3,16,.55)] ${MENU_SKIN[variant]}`}
          >
            {confirming ? (
              <>
                <p className="px-3 py-2 text-[13px] leading-4 text-white/75">
                  {t("sidebar.menu.delete_question")}
                </p>
                <button
                  type="button"
                  className={`${itemClass} !text-[#ff8d8d]`}
                  onClick={() => run(onDelete)}
                >
                  {t("sidebar.menu.delete_yes")}
                </button>
                <button type="button" className={itemClass} onClick={close}>
                  {t("sidebar.menu.delete_no")}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className={itemClass}
                  onClick={() => run(onCompare)}
                >
                  {t("compare.open")}
                </button>
                <button
                  type="button"
                  className={itemClass}
                  onClick={() => run(onEditRole)}
                >
                  {t("sidebar.menu.edit_role")}
                </button>
                {canBeCompared && (
                  <button
                    type="button"
                    className={itemClass}
                    onClick={() => run(onCompareWith)}
                  >
                    {t("sidebar.menu.compare_with")}
                  </button>
                )}
                <button
                  type="button"
                  className={itemClass}
                  onClick={() => setConfirming(true)}
                >
                  {t("sidebar.menu.delete")}
                </button>
              </>
            )}
          </div>
        </BodyPortal>
      )}
    </>
  );
};

export default RowMenu;
