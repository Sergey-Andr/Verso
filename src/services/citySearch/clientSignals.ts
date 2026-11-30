import { DEVICE_PLACE, LATEST_CITY, MY_CITIES } from "@/constants";
import { getCookie, getStoredData, safeJsonParse } from "@/utils/store";
import type { PlacePoint, SearchSignals } from "@/services/citySearch/types";
import { coarsenPoint } from "@/utils/coordinates";

type StoredPlace = {
  lat?: unknown;
  lon?: unknown;
};

const toPoint = (place: StoredPlace | null | undefined): PlacePoint | null => {
  const lat = Number(place?.lat);
  const lon = Number(place?.lon);
  return Number.isFinite(lat) && Number.isFinite(lon)
    ? coarsenPoint({ lat, lon })
    : null;
};

export const readSearchSignals = (): SearchSignals => {
  if (typeof window === "undefined") return {};

  let timeZone: string | undefined;
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {}

  const stored = getStoredData(MY_CITIES);
  const saved: StoredPlace[] = Array.isArray(stored) ? stored : [];
  const savedPlaces = saved.map(toPoint).filter((point): point is PlacePoint => !!point);

  return {
    timeZone,
    device: toPoint(getStoredData(DEVICE_PLACE)),
    savedPlaces,
    latest: toPoint(safeJsonParse<StoredPlace>(getCookie(LATEST_CITY))),
  };
};
