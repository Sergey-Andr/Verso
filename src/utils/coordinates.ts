export const COORDINATE_DIGITS = 2;

export const PUBLISHED_PLACE_DIGITS = 5;

const scale = 10 ** COORDINATE_DIGITS;

export const roundCoordinate = (value: number): number =>
  Math.round(value * scale) / scale;

type Coordinate = number | string;

export const fractionDigits = (value: Coordinate): number => {
  const text = typeof value === "string" ? value.trim() : String(value);
  if (!text || !Number.isFinite(Number(text))) return 0;
  const [mantissa, exponent = "0"] = text.toLowerCase().split("e");
  const fraction = mantissa.split(".")[1]?.length ?? 0;
  return Math.max(0, fraction - Number(exponent));
};

export const isSensorPrecise = (value: Coordinate): boolean =>
  fractionDigits(value) > PUBLISHED_PLACE_DIGITS;

export const isSensorPoint = (point: {
  lat: Coordinate;
  lon: Coordinate;
}): boolean => isSensorPrecise(point.lat) || isSensorPrecise(point.lon);

export const coarsenPoint = <T extends { lat: Coordinate; lon: Coordinate }>(
  point: T,
): T =>
  isSensorPoint(point)
    ? {
        ...point,
        lat: roundCoordinate(Number(point.lat)),
        lon: roundCoordinate(Number(point.lon)),
      }
    : point;
