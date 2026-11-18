export type LocalCandidate = {
  id: number;
  countryCode: string;
  population: number;
  typos: number;
  whole: boolean;
};

export type CountryAffinity = Record<string, number>;

export type PlacePoint = { lat: number; lon: number };

export type SearchSignals = {
  timeZone?: string;
  device?: PlacePoint | null;
  ownPlaces?: PlacePoint[];
  savedPlaces?: PlacePoint[];
  latest?: PlacePoint | null;
};
