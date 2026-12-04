export type CitiesSummary = {
  city: string;
  lat: number;
  lon: number;
  weatherCode: number;
  timezone?: string;
  utcOffsetSeconds?: number;
  tempMin: number;
  tempMax: number;
  temperature: number;
  country: string;
  geonameId?: number;
  needTranslate: boolean;
}[];
