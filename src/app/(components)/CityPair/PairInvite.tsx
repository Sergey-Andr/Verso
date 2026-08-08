"use client";
import React from "react";
import { useTranslation } from "react-i18next";
import { publish } from "@/providers/WebSocketProvider";
import { OPEN_CITY_SEARCH } from "@/constants";

const PairInvite = ({ variant }: { variant: "add" | "role" }) => {
  const { t } = useTranslation();

  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl border border-dashed border-[rgba(179,151,253,.35)] px-3 py-2">
      <span
        aria-hidden
        className="h-12 w-12 shrink-0 rounded-full border border-dashed border-white/20"
      />

      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm text-white/60">
          {t(`pair.invite_${variant}_title`)}
        </span>
        <span className="mt-0.5 block text-[13px] leading-4 text-white/45">
          {t(`pair.invite_${variant}_text`)}
        </span>
        <button
          type="button"
          onClick={() => publish(OPEN_CITY_SEARCH, undefined)}
          className="text-soft-purple mt-1.5 cursor-pointer text-[13px] leading-4 font-semibold hover:text-white"
        >
          {t(`pair.invite_${variant}_action`)}
        </button>
      </span>
    </div>
  );
};

export default PairInvite;
