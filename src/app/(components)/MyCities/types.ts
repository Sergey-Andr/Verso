export const ROLE_CATEGORIES = ["mine", "family", "friends", "places"] as const;

export type RoleCategory = (typeof ROLE_CATEGORIES)[number];

export type CityRole = {
  category: RoleCategory;
  caption?: string;
};

export type StoredCity = {
  cityLabel: string;
  country?: string;
  lat: number;
  lon: number;
  geonameId?: number;
  role?: CityRole;
  isHome?: boolean;
};

export type CityWeather =
  | { status: "loading" }
  | { status: "error" }
  | {
      status: "ready";
      weatherCode: number;
      temperature: number;
      isNight: boolean;
      timezone?: string;
      utcOffsetSeconds?: number;
    };
