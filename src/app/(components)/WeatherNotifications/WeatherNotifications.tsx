"use client";
import cx from "clsx";
import { useTranslation } from "react-i18next";
import dayjs from "@/utils/dayjs";
import { toLanguage } from "@/constants/i18n";
import { getStoredData } from "@/utils/store";
import { TIMESTAMP } from "@/app/(pages)/Home/constants/shared";
import {
  NotificationStatus,
  useWeatherNotifications,
} from "@/app/(components)/WeatherNotifications/useWeatherNotifications";

type Props = { variant: "desktop" | "mobile" };

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

const NOTICE: Partial<Record<NotificationStatus, string>> = {
  unsupported: "notifications.unsupported",
  "ios-install": "notifications.ios_install",
  "worker-off": "notifications.worker_off",
  "server-off": "notifications.server_off",
  denied: "notifications.denied",
};

const field =
  "min-w-0 cursor-pointer rounded-lg border border-[rgba(179,151,253,.2)] bg-[rgba(10,8,29,.55)] px-2 py-1.5 text-xs text-white disabled:cursor-default disabled:opacity-60";
const action =
  "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold disabled:cursor-default disabled:opacity-60";
const primary = `${action} bg-[linear-gradient(180deg,rgba(151,120,244,.34),rgba(108,84,178,.2))] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.12)]`;
const secondary = `${action} border border-[rgba(179,151,253,.2)] text-soft-purple`;

export const BellIcon = ({ size = 17 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </svg>
);

const WeatherNotifications = ({ variant }: Props) => {
  const { t, i18n } = useTranslation();
  const lang = toLanguage(i18n.language);
  const n = useWeatherNotifications(lang);

  const hourLabel = (hour: number) =>
    dayjs()
      .hour(hour)
      .minute(0)
      .format(getStoredData(TIMESTAMP) === "12" ? "hh:mm A" : "HH:mm");

  const notice = NOTICE[n.status];
  const ready = n.status === "on" || n.status === "off";
  const noCities = ready && !n.cities.length;

  return (
    <div
      className={cx(
        "flex flex-col gap-2",
        variant === "mobile" ? "mt-3" : "mt-3 basis-full pl-[52px]",
      )}
    >
      {notice && <p className="text-xs text-white/50">{t(notice)}</p>}
      {noCities && (
        <p className="text-xs text-white/50">{t("notifications.no_cities")}</p>
      )}
      {ready && !noCities && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor={`notify-city-${variant}`}>
              {t("notifications.city")}
            </label>
            <select
              id={`notify-city-${variant}`}
              className={cx(field, "max-w-[12rem] flex-1")}
              value={Math.max(0, n.cityIndex)}
              disabled={n.busy}
              onChange={(e) => n.selectCity(Number(e.target.value))}
            >
              {n.cities.map((city, index) => (
                <option key={`${city.lat},${city.lon}`} value={index}>
                  {city.cityLabel}
                </option>
              ))}
            </select>
            <label className="sr-only" htmlFor={`notify-hour-${variant}`}>
              {t("notifications.hour")}
            </label>
            <select
              id={`notify-hour-${variant}`}
              className={field}
              value={n.hour}
              disabled={n.busy}
              onChange={(e) => n.selectHour(Number(e.target.value))}
            >
              {HOURS.map((hour) => (
                <option key={hour} value={hour}>
                  {hourLabel(hour)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {n.status === "off" ? (
              <button
                type="button"
                className={primary}
                disabled={n.busy}
                onClick={n.enable}
              >
                {t("notifications.enable")}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className={primary}
                  disabled={n.busy}
                  onClick={n.sendNow}
                >
                  {n.sent
                    ? t("notifications.sent")
                    : t("notifications.send_now")}
                </button>
                <button
                  type="button"
                  className={secondary}
                  disabled={n.busy}
                  onClick={n.disable}
                >
                  {t("notifications.disable")}
                </button>
              </>
            )}
          </div>
          {n.status === "on" && n.cities[n.cityIndex] && (
            <p className="text-xs text-white/40">
              {t("notifications.enabled_at", {
                city: n.cities[n.cityIndex].cityLabel,
                time: hourLabel(n.hour),
              })}
            </p>
          )}
          {n.failed && (
            <p className="text-xs text-white/50">{t("notifications.error")}</p>
          )}
        </>
      )}
    </div>
  );
};

export default WeatherNotifications;
