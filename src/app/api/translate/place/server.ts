import OpenAI from "openai";
import { after } from "next/server";
import { db } from "@/db/client";
import reference from "./reference.json";
import { labelPlaces, labelRegion, type LabelDeps } from "./labels";
import { completePlace } from "./resolvePlace";
import { nameStore } from "./store";
import type { AskModel, Locale, PlaceInput, Reference, RegionInput } from "./types";

const MODEL = "gpt-4o-mini";
const PAGE_DEADLINE_MS = 2500;

const log = (severity: "INFO" | "ERROR", entry: Record<string, unknown>) =>
  (severity === "ERROR" ? process.stderr : process.stdout).write(
    `${JSON.stringify({ severity, where: "translate/place", ...entry })}\n`,
  );

const store = nameStore(db);
let client: OpenAI | null = null;

const openai = (): OpenAI | null => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  client ??= new OpenAI({ apiKey, timeout: 15_000, maxRetries: 1 });
  return client;
};

const modelAsker = (ai: OpenAI, signal?: AbortSignal): AskModel => async (messages, maxTokens) => {
  const completion = await ai.chat.completions.create(
    { model: MODEL, temperature: 0, max_tokens: maxTokens, messages },
    { signal },
  );
  return {
    text: completion.choices[0]?.message?.content ?? "",
    usage: {
      prompt: completion.usage?.prompt_tokens ?? 0,
      completion: completion.usage?.completion_tokens ?? 0,
    },
  };
};

const defer = (work: () => Promise<unknown>) => {
  try {
    after(work);
  } catch {
    void work();
  }
};

const deps = (ai: OpenAI, signal?: AbortSignal): LabelDeps => ({
  ask: modelAsker(ai, signal),
  reference: reference as Reference,
  store,
  defer,
  complete: (place) => completePlace(place),
  log: (entry) => log("ERROR", entry),
});

export const isConfigured = () => !!openai();

export const labelPlacesOnServer = (places: PlaceInput[], locale: Locale, signal?: AbortSignal) => {
  const ai = openai();
  if (!ai) throw new Error("OPENAI_API_KEY is not set");
  return labelPlaces(places, locale, deps(ai, signal));
};

export const regionLabelOnServer = async (
  region: RegionInput,
  locale: string,
): Promise<string | null> => {
  const ai = openai();
  if (!ai || (locale !== "uk" && locale !== "ru")) return null;
  const work = labelRegion(region, locale, deps(ai));
  const late = new Promise<null>((resolve) => setTimeout(() => resolve(null), PAGE_DEADLINE_MS));
  return Promise.race([work.catch(() => null), late]);
};
