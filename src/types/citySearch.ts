export type PreparedCities = {
  lat: number;
  lon: number;
  city: string;
  country: string;
  admin: string;
  adminId?: number;
  geonameId?: number;
  countryCode?: string;
  featureCode?: string;
  population?: number;
  needTranslate?: boolean;
}[];
