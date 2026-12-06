export type Locale = "uk" | "ru";

export type PlaceInput = {
  key: string;
  name: string;
  lat?: number;
  lon?: number;
  geonameId?: number;
  countryCode?: string;
  country?: string;
  admin?: string;
  adminId?: number;
  featureCode?: string;
  population?: number;
};

export type RegionInput = {
  id: number;
  name: string;
  countryCode?: string;
};

export type Reference = {
  examples: Record<string, string[][]>;
  regionExamples: Record<string, string[][]>;
  famous: Record<Locale, Record<string, string>>;
  namesakes: Record<string, string[]>;
};

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export type Usage = { prompt: number; completion: number };

export type AskModel = (
  messages: ChatMessage[],
  maxTokens: number,
) => Promise<{ text: string; usage: Usage }>;
