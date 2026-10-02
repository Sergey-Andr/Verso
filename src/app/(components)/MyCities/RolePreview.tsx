"use client";
import React, { useEffect, useState } from "react";
import CategoryIcon from "@/app/(components)/MyCities/CategoryIcon";
import { RoleCategory } from "@/app/(components)/MyCities/types";

const TYPE_MS = 90;
const TYPE_JITTER = 70;
const SPACE_PAUSE_MS = 150;
const ERASE_MS = 45;
const HOLD_MS = 1700;
const RESTART_MS = 280;

type RolePreviewProps = {
  cityLabel: string;
  category: RoleCategory | null;
  categoryLabel: string;
  caption: string;
  examples: string[];
  plateClassName?: string;
};

const commonPrefix = (a: string, b: string) => {
  let size = 0;
  while (size < a.length && size < b.length && a[size] === b[size]) size += 1;
  return size;
};

const RolePreview = ({
  cityLabel,
  category,
  categoryLabel,
  caption,
  examples,
  plateClassName,
}: RolePreviewProps) => {
  const [motion, setMotion] = useState(true);
  const [index, setIndex] = useState(0);
  const [length, setLength] = useState(0);
  const [erasing, setErasing] = useState(false);

  useEffect(() => {
    setMotion(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  const filled = Boolean(category) || Boolean(caption.trim());
  const running = !filled && motion && examples.length > 0;

  useEffect(() => {
    if (!running) return;

    const current = examples[index] ?? "";
    const next = examples[(index + 1) % examples.length] ?? "";
    const keep = commonPrefix(current, next);

    let delay: number;
    let advance: () => void;

    if (!erasing && length < current.length) {
      delay =
        TYPE_MS +
        Math.random() * TYPE_JITTER +
        (current[length] === " " ? SPACE_PAUSE_MS : 0);
      advance = () => setLength((value) => value + 1);
    } else if (!erasing) {
      delay = HOLD_MS;
      advance = () => setErasing(true);
    } else if (length > keep) {
      delay = ERASE_MS;
      advance = () => setLength((value) => value - 1);
    } else {
      delay = RESTART_MS;
      advance = () => {
        setIndex((value) => (value + 1) % examples.length);
        setErasing(false);
      };
    }

    const timer = setTimeout(advance, delay);
    return () => clearTimeout(timer);
  }, [running, examples, index, length, erasing]);

  const typed = running
    ? (examples[index] ?? "").slice(0, length)
    : (examples[0] ?? "");
  const settled = !running && !filled;

  return (
    <div
      aria-hidden
      className={`mb-5 rounded-2xl border px-3 py-2.5 ${plateClassName ?? "border-[rgba(179,151,253,.2)] bg-[rgba(10,8,29,.45)]"}`}
    >
      <span className="block truncate text-sm leading-4 text-white">
        {cityLabel}
      </span>
      <span className="mt-1 flex min-h-3.5 items-center gap-1 text-[11px] leading-3.5 text-soft-purple">
        {filled ? (
          <>
            {category && (
              <CategoryIcon category={category} className="h-3 w-3 shrink-0" />
            )}
            <span className="truncate">{caption.trim() || categoryLabel}</span>
          </>
        ) : (
          <span className="truncate">
            {typed}
            {!settled && (
              <span
                className={
                  length === (examples[index] ?? "").length && !erasing
                    ? "animate-pulse"
                    : ""
                }
              >
                ▌
              </span>
            )}
          </span>
        )}
      </span>
    </div>
  );
};

export default RolePreview;
