import { coarsenPoint, isSensorPoint } from "@/utils/coordinates";

export const coarsenedLatestCity = (raw: string | undefined): string | null => {
  if (!raw) return null;
  let value: any;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!value || typeof value !== "object") return null;
  if (typeof value.lat !== "number" && typeof value.lat !== "string")
    return null;
  if (typeof value.lon !== "number" && typeof value.lon !== "string")
    return null;
  if (!isSensorPoint(value)) return null;
  return JSON.stringify(coarsenPoint(value));
};
