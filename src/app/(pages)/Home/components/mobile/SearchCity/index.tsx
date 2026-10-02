"use client";

import React, { memo, useEffect, useId, useRef, useState } from "react";
import { useSubscription } from "@/providers/WebSocketProvider";
import cx from "clsx";
import { fetchCitiesSummary } from "@/app/(pages)/Home/services/fetchCitiesSummary";
import { CitiesSummary } from "@/app/(pages)/Home/types/citiesSummary";
import { useTranslation } from "react-i18next";
import CityCard from "@/app/(pages)/Home/components/mobile/SearchCity/components/CityCard";
import MyCityCard from "@/app/(pages)/Home/components/mobile/SearchCity/components/MyCityCard";
import { HandleCitySearchBtn } from "@/app/(pages)/Home/types/handlers";
import SearchCity from "@/app/(components)/SearchCity";
import { getStoredData } from "@/utils/store";
import { REQUESTED_CITIES } from "@/constants";
import { SearchingCityStates } from "@/types/subscriptions";
import { PreparedCities } from "@/types/citySearch";
import RoleDialog from "@/app/(components)/MyCities/RoleDialog";
import CompareDialog from "@/app/(components)/Compare/CompareDialog";
import { useMyCities } from "@/app/(components)/MyCities/useMyCities";
import { cityKey } from "@/app/(components)/MyCities/utils/sameCity";

type SearchCityProps = {
  handleCitySearchBtn: HandleCitySearchBtn;
  isCitySearchOpen: boolean;
};

export type SearchedCities = Omit<
  CitiesSummary[number],
  keyof PreparedCities[number]
> &
  PreparedCities[number];

const SearchCityMobile = ({
  handleCitySearchBtn,
  isCitySearchOpen,
}: SearchCityProps) => {
  const headingId = useId();
  const { t, i18n } = useTranslation();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  const [searchedCity, setSearchedCity] = useState<SearchedCities[]>([]);
  const [cities, setCities] = useState<CitiesSummary>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const myCities = useMyCities();

  useEffect(() => {
    if (isCitySearchOpen) {
      prevFocusRef.current = document.activeElement as HTMLElement | null;
      closeBtnRef.current?.focus();
    } else {
      prevFocusRef.current?.focus?.();
    }
  }, [isCitySearchOpen]);

  useSubscription(REQUESTED_CITIES, (value: SearchingCityStates) => {
    if (value.status === "pending") {
      setSearchedCity([]);
      setIsLoading(true);
      setIsError(false);
    } else if (value.status === "error") {
      setIsError(true);
      setIsLoading(false);
    } else {
      setSearchedCity(getStoredData(REQUESTED_CITIES));
      setIsLoading(false);
      setIsError(false);
    }
  });

  useEffect(() => {
    let canceled = false;
    (async () => {
      setSummaryLoading(true);
      try {
        const res = await fetchCitiesSummary(i18n.language);
        if (!canceled) setCities(res);
      } finally {
        if (!canceled) setSummaryLoading(false);
      }
    })();
    return () => {
      canceled = true;
    };
  }, [i18n.language]);

  useEffect(() => {
    if (!isCitySearchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleCitySearchBtn(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isCitySearchOpen, handleCitySearchBtn]);

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      className={cx(
        "absolute inset-0 z-50 flex h-screen w-screen flex-col p-6 pb-0 duration-200 will-change-[opacity,scale]",
        isCitySearchOpen
          ? "scale-100 opacity-100"
          : "pointer-events-none scale-95 opacity-0",
      )}
      style={{ contentVisibility: "auto" }}
    >
      <button
        ref={closeBtnRef}
        aria-label={t("header.settings.aria_close")}
        onClick={() => handleCitySearchBtn(false)}
        className="relative z-50 mb-4 h-8 w-8 before:absolute before:top-2 before:left-0 before:h-1 before:w-4 before:-rotate-45 before:bg-stone-400 after:absolute after:top-4 after:left-0 after:h-1 after:w-4 after:rotate-45 after:bg-stone-400"
      >
        <p id={headingId} className="ml-10 h-fit w-fit text-2xl">
          Verso
        </p>
      </button>

      <div className="relative z-60 mb-8 min-h-11 w-full">
        <SearchCity isMobile />
      </div>

      {isError ? (
        <div className="relative z-50 flex flex-1 items-center justify-center">
          <div className="text-center">
            <p className="mb-4 opacity-80">
              {t("header.search_city.city_not_found")}
            </p>
          </div>
        </div>
      ) : isLoading ? (
        <div className="absolute inset-0 z-50 flex h-full w-full items-center justify-center">
          <div className="loader" aria-label={t("a11y.loading")} />
        </div>
      ) : searchedCity.length > 0 ? (
        <ul className="relative z-50 overflow-auto">
          {searchedCity.map((city, i) => (
            <CityCard
              key={`${city.city}_${city.lat}_${city.lon}_${city?.country}`}
              city={city}
              t={t}
              i={i}
              handleCitySearchBtn={handleCitySearchBtn}
            />
          ))}
        </ul>
      ) : (
        <div className="relative z-50 overflow-auto">
          <h2 className="relative z-50 mb-6 w-full text-center text-sm tracking-[1px] text-white/75 uppercase">
            {t("sidebar.my_cities")}
          </h2>
          <ul>
            {myCities.isEmpty && (
              <li className="relative z-50 mb-6 px-4 text-center text-sm leading-5 text-white/55">
                {t("sidebar.empty_my_cities")}
              </li>
            )}
            {myCities.cities.map((city, i) => (
              <MyCityCard
                key={cityKey(city)}
                city={city}
                weather={myCities.weather[cityKey(city)]}
                index={i}
                onOpen={() => {
                  myCities.rememberCity(city);
                  handleCitySearchBtn(false);
                }}
                onEditRole={() => myCities.editRole(city)}
                onCompare={() => myCities.openCompare(city)}
                onCompareWith={() => myCities.compareWith(city)}
                onDelete={() => myCities.removeCity(city)}
              />
            ))}

            {myCities.comparable.length > 0 && (
              <li className="relative mb-4 h-fit w-full">
                <button
                  type="button"
                  onClick={() => myCities.openCompare()}
                  className="relative h-fit w-full cursor-pointer p-4 text-center text-base text-white/85"
                >
                  <span
                    aria-hidden
                    className="absolute inset-0 rounded-2xl border border-white bg-[#48319D]/20 mix-blend-overlay"
                  />
                  <span className="relative z-50">{t("compare.open")}</span>
                </button>
              </li>
            )}

            <li className="relative mb-10 h-fit w-full">
              <button
                type="button"
                onClick={myCities.addCurrent}
                disabled={myCities.currentSaved}
                className={cx(
                  "relative h-fit w-full p-4 text-center text-base",
                  myCities.currentSaved
                    ? "cursor-default text-white/45 opacity-60"
                    : "cursor-pointer text-white/85",
                )}
              >
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-2xl border border-white bg-[#48319D]/20 mix-blend-overlay"
                />
                <span className="relative z-50">
                  {myCities.currentSaved
                    ? t("sidebar.city_added")
                    : `+ ${t("sidebar.add_city")}`}
                </span>
              </button>
            </li>
          </ul>

          <h2 className="relative z-50 mb-6 w-full text-center text-sm tracking-[1px] text-white/75 uppercase">
            {t("footer.label")}
          </h2>
          {summaryLoading ? (
            <div className="flex justify-center py-8">
              <div className="loader" aria-label={t("a11y.loading")} />
            </div>
          ) : (
            <ul>
              {cities.map((city, i) => (
                <CityCard
                  key={`${city.city}_${city.lat}_${city.lon}_${city?.country}`}
                  city={city}
                  t={t}
                  i={i}
                  handleCitySearchBtn={handleCitySearchBtn}
                />
              ))}
            </ul>
          )}
        </div>
      )}

      <RoleDialog
        open={Boolean(myCities.dialog)}
        mode={myCities.dialog?.mode ?? "edit"}
        cityLabel={myCities.dialog?.city.cityLabel ?? ""}
        initialRole={myCities.dialog?.city.role}
        onSave={myCities.saveRole}
        onClose={myCities.closeDialog}
        variant="mobile"
      />

      <CompareDialog
        open={myCities.comparing}
        here={myCities.here}
        options={myCities.comparable}
        selected={myCities.compareTarget}
        onSelect={myCities.selectCompare}
        onClose={myCities.closeCompare}
        variant="mobile"
      />

      <div
        className="from-deep-indigo to-charcoal-indigo absolute inset-0 h-full w-full bg-linear-145"
        aria-hidden
        style={{ contentVisibility: "auto", contain: "paint" }}
      />
      <div
        className="bg-soft-purple/10 absolute inset-0 z-1 h-full w-full blur-3xl"
        aria-hidden
        style={{ contentVisibility: "auto", contain: "paint" }}
      />
      <div
        className="to-soft-purple/20 fixed inset-0 z-1 h-full w-full bg-gradient-to-b from-transparent from-50%"
        aria-hidden
        style={{ contentVisibility: "auto", contain: "paint" }}
      />
      <div className="fixed inset-0 z-1 h-full w-full" aria-hidden>
        <div
          className="bg-violet/20 absolute top-4/12 left-1/2 -z-1 h-72 w-72 -translate-x-1/2 -translate-y-4/12 rounded-full blur-3xl brightness-125"
          style={{ contentVisibility: "auto", contain: "paint" }}
        />
        <div
          className="bg-violet/20 absolute bottom-4/12 left-1/2 -z-1 h-72 w-72 -translate-x-1/2 translate-y-4/12 rounded-full blur-3xl brightness-125"
          style={{ contentVisibility: "auto", contain: "paint" }}
        />
        <div
          className="bg-violet/20 absolute bottom-0/12 left-1/2 -z-1 h-72 w-72 -translate-x-1/2 -translate-y-0/12 rounded-full blur-3xl brightness-125"
          style={{ contentVisibility: "auto", contain: "paint" }}
        />
      </div>
    </section>
  );
};

export default memo(SearchCityMobile);
