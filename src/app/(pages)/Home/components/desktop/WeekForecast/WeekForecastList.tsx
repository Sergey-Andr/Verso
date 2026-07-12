"use client";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import ForecastDayRow from "@/app/(pages)/Home/components/desktop/WeekForecast/components/ForecastDayRow";
import { WeatherForecastData } from "@/types/forecast";
import { useSubscription } from "@/providers/WebSocketProvider";
import { ACTIVE_DAY } from "@/app/(pages)/Home/constants/shared";

/*
 * Вертикальный вариант недельного прогноза для левой колонки сетки.
 * Логика выбора дня идентична горизонтальному WeekForecast (pub/sub ACTIVE_DAY).
 */
const WeekForecastList = ({
  forecast,
  currentDay,
}: {
  forecast: WeatherForecastData;
  currentDay: string;
}) => {
  const { t, i18n } = useTranslation();
  const [selectedDay, setIsSelected] = useState(currentDay);

  useSubscription(ACTIVE_DAY, (value) => {
    setIsSelected(value);
  });

  return (
    <>
      <h3 className="relative z-50 mb-3 flex text-3xl">
        {t("week_forecast.label")}
      </h3>
      <ul className="relative z-10 flex h-full w-full flex-col justify-between gap-1">
        {Object.values(forecast).map((day) => (
          <ForecastDayRow
            key={day.date}
            day={day}
            selectedDay={selectedDay}
            t={t}
            i18n={i18n}
          />
        ))}
      </ul>
      <div className="bg-violet/60 absolute top-1/4 left-1/4 -z-1 h-40 w-40 rounded-3xl blur-2xl brightness-125" />
      <div className="bg-violet/60 absolute bottom-1/4 right-1/4 -z-1 h-40 w-40 rounded-3xl blur-2xl brightness-125" />
    </>
  );
};

export default WeekForecastList;
