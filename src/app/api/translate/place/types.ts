export type Locale = "uk" | "ru";

export type PlaceInput = {
  key: string;
  name: string;
  lat: number;
  lon: number;
  geonameId?: number;
  countryCode?: string;
  country?: string;
  admin?: string;
  featureCode?: string;
  population?: number;
  pointIsPlace?: boolean;
};

export type Reference = {
  examples: Record<string, string[][]>;
  famous: Record<Locale, Record<string, string>>;
};

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export type AskModel = (messages: ChatMessage[]) => Promise<string>;
