import { DEVICE_PLACE, LATEST_CITY, MY_CITIES } from "@/constants";
import { getCookie, getStoredData, safeJsonParse } from "@/utils/store";
import type { PlacePoint, SearchSignals } from "@/services/citySearch/types";

type StoredPlace = {
  lat?: unknown;
  lon?: unknown;
  isHome?: boolean;
  role?: { category?: string };
};

const toPoint = (place: StoredPlace | null | undefined): PlacePoint | null => {
  const lat = Number(place?.lat);
  const lon = Number(place?.lon);
  return Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon } : null;
};

const isOwn = (place: StoredPlace) =>
  place.isHome === true || place.role?.category === "mine";

export const readSearchSignals = (): SearchSignals => {
  if (typeof window === "undefined") return {};

  let timeZone: string | undefined;
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {}

  const stored = getStoredData(MY_CITIES);
  const saved: StoredPlace[] = Array.isArray(stored) ? stored : [];
  const ownPlaces: PlacePoint[] = [];
  const savedPlaces: PlacePoint[] = [];
  for (const place of saved) {
    const point = toPoint(place);
    if (point) (isOwn(place) ? ownPlaces : savedPlaces).push(point);
  }

  return {
    timeZone,
    device: toPoint(getStoredData(DEVICE_PLACE)),
    ownPlaces,
    savedPlaces,
    latest: toPoint(safeJsonParse<StoredPlace>(getCookie(LATEST_CITY))),
  };
};
