"use client";
import React from "react";
import cx from "clsx";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { toLanguage } from "@/constants/i18n";
import { cityPagePath } from "@/constants";
import CityRow from "@/app/(Header)/components/SidebarMyCities/components/CityRow";
import RoleDialog from "@/app/(components)/MyCities/RoleDialog";
import CompareDialog from "@/app/(components)/Compare/CompareDialog";
import { StoredCity } from "@/app/(components)/MyCities/types";
import { cityKey } from "@/app/(components)/MyCities/utils/sameCity";
import { useMyCities } from "@/app/(components)/MyCities/useMyCities";

const SidebarMyCities = () => {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const myCities = useMyCities();

  const openCity = (city: StoredCity) => {
    myCities.rememberCity(city);
    router.push(
      cityPagePath(
        {
          name: city.cityLabel,
          geonameId: city.geonameId,
          lat: city.lat,
          lon: city.lon,
        },
        toLanguage(i18n.language),
      ),
    );
    router.refresh();
  };

  return (
    <nav aria-label={t("sidebar.my_cities")}>
      <h4 className="mb-2 px-2 text-xs tracking-[0.12em] text-white/45 uppercase">
        {t("sidebar.my_cities")}
      </h4>

      <ul className="flex flex-col gap-1">
        {myCities.isEmpty && (
          <li className="px-2 py-1.5 text-[13px] leading-4 text-white/45">
            {t("sidebar.empty_my_cities")}
          </li>
        )}
        {myCities.cities.map((city) => (
          <CityRow
            key={cityKey(city)}
            city={city}
            weather={myCities.weather[cityKey(city)]}
            isActive={myCities.isActive(city)}
            onOpen={() => openCity(city)}
            onEditRole={() => myCities.editRole(city)}
            onCompare={() => myCities.openCompare(city)}
            onCompareWith={() => myCities.compareWith(city)}
            onDelete={() => myCities.removeCity(city)}
          />
        ))}

        {myCities.comparable.length > 0 && (
          <li>
            <button
              type="button"
              onClick={() => myCities.openCompare()}
              className="w-full cursor-pointer rounded-2xl border border-[rgba(179,151,253,.35)] bg-[rgba(10,8,29,.4)] px-2.5 py-2 text-[13px] font-semibold text-white/75 duration-200 hover:border-[rgba(179,151,253,.7)] hover:text-white"
            >
              {t("compare.open")}
            </button>
          </li>
        )}

        <li>
          <button
            type="button"
            onClick={myCities.addCurrent}
            disabled={myCities.currentSaved}
            className={cx(
              "w-full cursor-pointer rounded-2xl border border-dashed border-white/25 px-2.5 py-2 text-[13px] text-white/55 duration-200",
              myCities.currentSaved
                ? "cursor-default opacity-50"
                : "hover:border-white/50 hover:text-white",
            )}
          >
            {myCities.currentSaved
              ? t("sidebar.city_added")
              : `+ ${t("sidebar.add_city")}`}
          </button>
        </li>
      </ul>

      <RoleDialog
        open={Boolean(myCities.dialog)}
        mode={myCities.dialog?.mode ?? "edit"}
        cityLabel={myCities.dialog?.city.cityLabel ?? ""}
        initialRole={myCities.dialog?.city.role}
        onSave={myCities.saveRole}
        onClose={myCities.closeDialog}
      />

      <CompareDialog
        open={myCities.comparing}
        here={myCities.here}
        options={myCities.comparable}
        selected={myCities.compareTarget}
        onSelect={myCities.selectCompare}
        onClose={myCities.closeCompare}
      />
    </nav>
  );
};

export default SidebarMyCities;
