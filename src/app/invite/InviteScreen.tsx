"use client";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import cx from "clsx";
import { useTranslation } from "react-i18next";
import { MY_CITIES } from "@/constants";
import { toLanguage } from "@/constants/i18n";
import { getStoredData } from "@/utils/store";
import { useSubscription } from "@/providers/WebSocketProvider";
import CategoryIcon from "@/app/(components)/MyCities/CategoryIcon";
import { StoredCity } from "@/app/(components)/MyCities/types";
import {
  cityKey,
  sameCity,
} from "@/app/(components)/MyCities/utils/sameCity";
import { readStoredCities } from "@/app/(components)/MyCities/utils/roles";
import { storeCity } from "@/app/(components)/MyCities/useMyCities";
import ComparePair, {
  COMPARE_SKIN,
} from "@/app/(components)/Compare/ComparePair";
import { useComparePair } from "@/app/(components)/Compare/useComparePair";
import { clampCaption } from "@/app/(components)/Compare/utils/compareText";
import { Invite, toStoredCity } from "@/app/(components)/Invite/inviteLink";
import { pickOwnSides } from "@/app/(components)/Invite/pickOwnSides";

type InviteScreenProps = {
  invite: Invite;
  own: StoredCity | null;
  variant: "desktop" | "mobile";
};

const InviteScreen = ({ invite, own, variant }: InviteScreenProps) => {
  const { t, i18n } = useTranslation();
  const skin = COMPARE_SKIN[variant];
  const compact = variant === "mobile";
  const [saved, setSaved] = useState<StoredCity[]>([]);
  const [chosen, setChosen] = useState<string | null>(null);

  useEffect(() => {
    setSaved(readStoredCities(getStoredData(MY_CITIES)));
  }, []);

  useSubscription(MY_CITIES, () =>
    setSaved(readStoredCities(getStoredData(MY_CITIES))),
  );

  const sender = useMemo(() => toStoredCity(invite.sender), [invite.sender]);

  const { options, fallback } = useMemo(
    () => pickOwnSides(invite, own, saved),
    [invite, own, saved],
  );

  const left =
    options.find((city) => cityKey(city) === chosen) ??
    options[0] ??
    fallback?.city ??
    null;

  const pair = useComparePair(left, sender, true, compact);
  const senderSaved = saved.some((city) => sameCity(city, sender));

  const captionOf = (city: StoredCity): string => {
    if (fallback && city === fallback.city) return fallback.caption;
    if (own && sameCity(city, own)) return t("compare.me");
    return clampCaption(
      city.role
        ? city.role.caption || t(`sidebar.role.category.${city.role.category}`)
        : (city.country ?? ""),
    );
  };

  return (
    <main
      className={cx(
        "flex w-full justify-center",
        compact ? "min-h-dvh items-center p-4" : "py-4",
      )}
    >
      <section
        aria-label={t("invite.title")}
        className={cx(
          "relative w-full max-w-4xl overflow-hidden rounded-3xl border p-5 text-white sm:p-6",
          skin.panel,
        )}
      >
        <h1 className="mb-4 text-base font-bold">{t("invite.title")}</h1>

        {left ? (
          <ComparePair
            left={left}
            right={sender}
            leftCaption={captionOf(left)}
            rightCaption={t("invite.sender")}
            pair={pair}
            compact={compact}
            surface={skin.surface}
          />
        ) : null}

        <button
          type="button"
          onClick={() => storeCity(sender)}
          disabled={senderSaved}
          className={cx(
            "mt-4 w-full cursor-pointer rounded-2xl border px-4 py-3 text-sm font-semibold [transition:var(--tr)]",
            skin.chip,
            senderSaved
              ? "cursor-default opacity-50"
              : "hover:border-white/50 hover:text-white",
          )}
        >
          {senderSaved
            ? t("invite.saved")
            : `${t("invite.save")}: ${invite.sender.cityLabel}`}
        </button>

        {options.length > 1 && (
          <div className="mt-5">
            <p className="mb-2 text-xs tracking-[0.12em] text-white/45 uppercase">
              {t("invite.with_label")}
            </p>
            <ul className="flex flex-wrap gap-2">
              {options.map((city) => {
                const active = left && cityKey(city) === cityKey(left);
                return (
                  <li key={cityKey(city)}>
                    <button
                      type="button"
                      onClick={() => setChosen(cityKey(city))}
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

        <Link
          href={`/${toLanguage(i18n.language)}`}
          className="mt-5 block text-center text-[13px] text-white/55 underline-offset-4 [transition:var(--tr)] hover:text-white hover:underline"
        >
          {t("invite.open_home")}
        </Link>
      </section>
    </main>
  );
};

export default InviteScreen;
