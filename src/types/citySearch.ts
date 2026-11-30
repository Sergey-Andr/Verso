export type PreparedCities = {
  lat: number;
  lon: number;
  city: string;
  country: string;
  admin: string;
  geonameId?: number;
  needTranslate?: boolean;
}[];
