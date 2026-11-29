import { WeatherForecastData } from "@/types/forecast";

export type WeatherPageProps = {
  country?: string;
  weather: WeatherForecastData;
  city: string;
  place?: string;
  lat: number;
  lon: number;
  isFirstEnter?: boolean;
  fetchedAt?: number;
  isStale?: boolean;
};
