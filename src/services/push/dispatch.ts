import { PushSubscriptionRow } from "@/db/schema";
import { toLanguage } from "@/constants/i18n";
import { fetchForecast } from "@/services/forecast";
import { isDue } from "@/services/push/due";
import { VapidKeys } from "@/services/push/keys";
import { buildNotification } from "@/services/push/message";
import { resolvePlaceId } from "@/services/placeLookup";
import { PushOutcome, sendPush } from "@/services/push/send";
import { WeatherForecastData } from "@/types/forecast";

export type Delivery = {
  endpoint: string;
  outcome: PushOutcome | "no-forecast";
};

const placeKey = (row: PushSubscriptionRow) =>
  `${row.lat.toFixed(2)},${row.lon.toFixed(2)}`;

export const deliver = async (
  rows: PushSubscriptionRow[],
  keys: VapidKeys,
  now: Date,
  loadForecast: (lat: number, lon: number) => Promise<WeatherForecastData> = (
    lat,
    lon,
  ) => fetchForecast({ lat, lon }),
): Promise<Delivery[]> => {
  const forecasts = new Map<string, Promise<WeatherForecastData | null>>();
  const forecastFor = (row: PushSubscriptionRow) => {
    const key = placeKey(row);
    let pending = forecasts.get(key);
    if (!pending) {
      pending = loadForecast(row.lat, row.lon).catch((error) => {
        console.error("push forecast failed:", error);
        return null;
      });
      forecasts.set(key, pending);
    }
    return pending;
  };

  const placeIds = new Map<string, Promise<number | null>>();
  const placeIdFor = (row: PushSubscriptionRow) => {
    const key = `${row.lat},${row.lon},${row.cityLabel},${row.lang}`;
    let pending = placeIds.get(key);
    if (!pending) {
      pending = resolvePlaceId({
        lat: row.lat,
        lon: row.lon,
        names: [row.cityLabel],
        lang: toLanguage(row.lang),
      });
      placeIds.set(key, pending);
    }
    return pending;
  };

  const deliveries: Delivery[] = [];
  for (const row of rows) {
    const forecast = await forecastFor(row);
    const message = forecast
      ? buildNotification({
          forecast,
          cityLabel: row.cityLabel,
          lat: row.lat,
          lon: row.lon,
          placeId: await placeIdFor(row),
          lang: toLanguage(row.lang),
          now,
        })
      : null;
    if (!message) {
      deliveries.push({ endpoint: row.endpoint, outcome: "no-forecast" });
      continue;
    }
    const outcome = await sendPush(
      { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
      message,
      keys,
    );
    deliveries.push({ endpoint: row.endpoint, outcome });
  }
  return deliveries;
};

export const dueSubscriptions = (
  rows: PushSubscriptionRow[],
  now: Date,
): PushSubscriptionRow[] => rows.filter((row) => isDue(row, now));
