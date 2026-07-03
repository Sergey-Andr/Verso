export const WEATHER_ICON_MAP: Record<number, number> = {
  48: 45,
  51: 61,
  53: 63,
  55: 65,
  56: 66,
  57: 67,
} as const;

export const weatherIconCorrection = (code: number) => {
  if ([48, 51, 53, 55, 56, 57].includes(code)) return WEATHER_ICON_MAP[code];
  return code;
};

export const getWeatherIcon = (code: number): number => {
  if (code === 0 || code === 3 || code === 1) return code;
  if ([80, 81, 82, 85, 86].includes(code)) return 1;
  return 2;
};

const NIGHT_VARIANT_ICONS = new Set<number>([0]);

export const getWeatherIconName = (code: number, isNight = false): string => {
  const icon = getWeatherIcon(code);
  return isNight && NIGHT_VARIANT_ICONS.has(icon) ? `${icon}.night` : `${icon}`;
};
