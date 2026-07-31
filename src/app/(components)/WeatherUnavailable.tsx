import React from "react";
import { useTranslation } from "@/../i18n.server";

type Props = {
  city?: string;
};

export default async function WeatherUnavailable({ city }: Props) {
  const { t } = await useTranslation();

  return (
    <main className="flex min-h-[60dvh] w-full flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-2xl font-semibold text-white">
        {city
          ? t("errors.forecast_title_city", { cityName: city })
          : t("errors.forecast_title")}
      </h1>
      <p className="max-w-md text-base text-white/70">
        {t("errors.forecast_text")}
      </p>
    </main>
  );
}
