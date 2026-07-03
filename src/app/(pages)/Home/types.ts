import { WeatherForecastData } from "@/types/forecast";

export type WeatherPageProps = {
  weather: WeatherForecastData;
  city: string;
  lat: number;
  lon: number;
  isFirstEnter?: boolean;
};
