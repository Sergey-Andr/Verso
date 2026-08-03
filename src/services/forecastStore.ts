import { eq, lt } from "drizzle-orm";
import { db } from "@/db/client";
import { forecastCache } from "@/db/schema";
import { WeatherForecastData } from "@/types/forecast";

export type StoredForecast = { data: WeatherForecastData; fetchedAt: number };

export const readSharedForecast = async (
  coords: string,
): Promise<StoredForecast | null> => {
  if (!db) return null;

  try {
    const [row] = await db
      .select({
        payload: forecastCache.payload,
        fetchedAt: forecastCache.fetchedAt,
      })
      .from(forecastCache)
      .where(eq(forecastCache.coords, coords))
      .limit(1);
    if (!row || !Object.keys(row.payload).length) return null;
    return { data: row.payload, fetchedAt: row.fetchedAt.getTime() };
  } catch (error) {
    console.error("shared forecast read failed:", error);
    return null;
  }
};

export const writeSharedForecast = async (
  coords: string,
  data: WeatherForecastData,
): Promise<void> => {
  if (!db || !Object.keys(data).length) return;

  try {
    await db
      .insert(forecastCache)
      .values({ coords, payload: data, fetchedAt: new Date() })
      .onConflictDoUpdate({
        target: forecastCache.coords,
        set: { payload: data, fetchedAt: new Date() },
      });
  } catch (error) {
    console.error("shared forecast write failed:", error);
  }
};

export const dropStaleForecasts = async (olderThan: Date): Promise<number> => {
  if (!db) return 0;

  try {
    const removed = await db
      .delete(forecastCache)
      .where(lt(forecastCache.fetchedAt, olderThan))
      .returning({ coords: forecastCache.coords });
    return removed.length;
  } catch (error) {
    console.error("shared forecast cleanup failed:", error);
    return 0;
  }
};
