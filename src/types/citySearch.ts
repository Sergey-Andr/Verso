export type PreparedCities = {
  lat: number;
  lon: number;
  city: string;
  country: string;
  countryCode?: string;
  admin: string;
  needTranslate?: boolean;
}[];
