"use client";
import React from "react";
import cx from "clsx";
import { useTranslation } from "react-i18next";
import dayjs from "@/utils/dayjs";
import { useNetworkState } from "@/utils/networkState";

type Props = {
  fetchedAt?: number;
  isStale?: boolean;
  variant?: "inline" | "block";
  className?: string;
};

export const noticeTitleKey = ({
  network,
  isStale,
}: {
  network: ReturnType<typeof useNetworkState>;
  isStale: boolean;
}): string | null => {
  if (network === "offline") return "offline.title";
  if (network === "server-down") return "offline.server_title";
  if (isStale) return "offline.stale_title";
  return null;
};

const OfflineNotice = ({
  fetchedAt,
  isStale = false,
  variant = "inline",
  className,
}: Props) => {
  const { t, i18n } = useTranslation();
  const network = useNetworkState();

  const titleKey = noticeTitleKey({ network, isStale });
  if (!titleKey) return null;

  const moment = fetchedAt ? dayjs(fetchedAt).locale(i18n.language) : null;
  const isToday = moment ? moment.isSame(dayjs(), "day") : false;

  const updated = moment
    ? isToday
      ? t("offline.updated", { time: moment.format("HH:mm") })
      : t("offline.updated_full", {
          date: moment.format("DD MMMM"),
          time: moment.format("HH:mm"),
        })
    : null;

  return (
    <span
      role="status"
      aria-live="polite"
      className={cx(
        "inline-flex min-w-0 items-center gap-1.5 rounded-full border border-[rgba(255,196,120,.35)] bg-[rgba(255,196,120,.12)] px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap text-[#ffd7a1]",
        variant === "block" && "mt-2",
        className,
      )}
    >
      <span
        aria-hidden
        className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[#ffb765]"
      />
      <span className="truncate">
        {t(titleKey)}
        {updated ? (
          <span className="font-normal opacity-80"> · {updated}</span>
        ) : null}
      </span>
    </span>
  );
};

export default OfflineNotice;
