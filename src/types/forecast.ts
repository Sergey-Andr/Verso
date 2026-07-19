export type DeltaMetricKey =
  | "temperature"
  | "feelsLike"
  | "windSpeed"
  | "humidity"
  | "cloudCover"
  | "uvIndex"
  | "airQuality";

export type PollenData = {
  alder?: number[];
  birch?: number[];
  grass?: number[];
  mugwort?: number[];
  ragweed?: number[];
};

export type WeatherForecastData = {
  [key: string]: {
    date: string;
    temperature: number[];
    feelsLike: number[];
    windSpeed: number[];
    windDirection: number[];
    windGusts?: number[];
    humidity: number[];
    dewPoint?: number[];
    visibility?: number[];
    uvIndex: number[];
    cloudCover: string[];
    cloudCoverLow?: number[];
    cloudCoverMid?: number[];
    cloudCoverHigh?: number[];
    airQuality: number[];
    pm25?: number[];
    pm10?: number[];
    ozone?: number[];
    no2?: number[];
    pollen?: PollenData;
    isDay?: number[];
    hourlyWeatherCode?: number[];
    utcOffsetSeconds?: number;
    timezone?: string;
    lat?: number;
    lon?: number;
    weatherCode: number;
    precipitation: number;
    precipitationSum: number;
    precipitationHours: number;
    maxTemperature: number;
    minTemperature: number;
    sunshineDuration?: number;
    daylightDuration?: number;
    vsYesterday?: Partial<Record<DeltaMetricKey, number>>;
    tempVsPrev?: number;
  };
};

export type DailyWeatherForecastData = WeatherForecastData[string];

export type ForecastProps = {
  lat: number;
  lon: number;
};
