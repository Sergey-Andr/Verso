export const RAIN_CODES = new Set([
  51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99,
]);
export const SNOW_CODES = new Set([71, 73, 75, 77, 85, 86]);
export const CLEAR_CODES = new Set([0, 1]);
export const STORM_CODES = new Set([95, 96, 99]);

export const skyGradient = (weatherCode: number, isNight: boolean): string => {
  if (isNight)
    return "linear-gradient(180deg, #0b0724 0%, #1d1550 46%, #2f2270 78%)";
  if (STORM_CODES.has(weatherCode))
    return "linear-gradient(180deg, #14162f 0%, #2b2c4c 46%, #3d3d63 78%)";
  if (RAIN_CODES.has(weatherCode))
    return "linear-gradient(180deg, #161c3c 0%, #2f3a63 46%, #465278 78%)";
  if (SNOW_CODES.has(weatherCode))
    return "linear-gradient(180deg, #1c2450 0%, #414d80 46%, #67739c 78%)";
  if (CLEAR_CODES.has(weatherCode))
    return "linear-gradient(180deg, #14275e 0%, #3f63b4 46%, #6b90d8 78%)";
  return "linear-gradient(180deg, #181f45 0%, #363f74 46%, #4e578c 78%)";
};
