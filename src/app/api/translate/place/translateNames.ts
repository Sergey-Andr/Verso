import { checkAnswer, fixTwins } from "./checks";
import { bareAnswer, namesakePrompt, namesPrompt, parseLines } from "./prompt";
import { lev, soundSimilarity } from "./sound";
import type { AskModel, Locale, PlaceInput, Reference, Usage } from "./types";

export const BATCH = 10;
export const WORSE_SOUND_MARGIN = 0.1;
const TOKENS_PER_NAME = 24;

export type NamesResult = { names: (string | null)[]; usage: Usage };

const addUsage = (total: Usage, more: Usage) => {
  total.prompt += more.prompt;
  total.completion += more.completion;
};

export const isNamesake = (place: PlaceInput, reference: Reference): boolean => {
  const countries = reference.namesakes[place.name.toLowerCase()];
  return !!countries && countries.some((cc) => cc !== place.countryCode);
};

const chunks = <T,>(list: T[], size: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
};

export const decideAfterRetry = (
  place: PlaceInput,
  first: string,
  retried: string,
  locale: Locale,
  reference: Reference,
): string | null => {
  const second = fixTwins(retried, locale);
  const why2 = checkAnswer(second, place, locale, reference, false);
  const onlyFamous = checkAnswer(first, place, locale, reference, false) === null;
  if (onlyFamous && !why2) {
    const worse =
      soundSimilarity(place.name, second) < soundSimilarity(place.name, first) - WORSE_SOUND_MARGIN;
    if (worse) return null;
  }
  if (onlyFamous && (why2 || lev(first.toLowerCase(), second.toLowerCase()) <= 1)) return first;
  if (why2) return null;
  return second;
};

const retryNote = (
  place: PlaceInput,
  first: string,
  why: string,
  locale: Locale,
  reference: Reference,
) =>
  checkAnswer(first, place, locale, reference, false) === null
    ? `your answer «${first}» is a different, famous place; write how THIS place's name is pronounced by its locals, from scratch`
    : `your answer «${first}» was rejected: ${why}`;

export const translateNames = async (
  places: PlaceInput[],
  locale: Locale,
  reference: Reference,
  ask: AskModel,
  batch = BATCH,
): Promise<NamesResult> => {
  const usage: Usage = { prompt: 0, completion: 0 };
  const first: string[] = places.map(() => "");
  const settled: Record<number, string | null> = {};
  const indexed = places.map((place, index) => ({ place, index }));
  const namesakes = indexed.filter(({ place }) => isNamesake(place, reference));
  const plain = indexed.filter(({ place }) => !isNamesake(place, reference));

  await Promise.all([
    ...chunks(plain, batch).map(async (group) => {
      const { text, usage: u } = await ask(
        namesPrompt(group.map((g) => g.place), locale),
        TOKENS_PER_NAME * group.length,
      );
      addUsage(usage, u);
      const got = parseLines(text);
      group.forEach((g, i) => {
        first[g.index] = got.get(i) ?? "";
      });
    }),
    ...namesakes.map(async ({ place, index }) => {
      const messages = namesakePrompt(place, locale, reference);
      const { text, usage: u } = await ask(messages, TOKENS_PER_NAME);
      addUsage(usage, u);
      const answer = bareAnswer(text);
      first[index] = answer;
      const why = checkAnswer(answer, place, locale, reference);
      if (!why) {
        settled[index] = answer;
        return;
      }
      const retry = await ask(
        [
          ...messages,
          { role: "assistant", content: answer },
          { role: "user", content: `Rejected: ${why}. Answer again with the bare name.` },
        ],
        TOKENS_PER_NAME,
      );
      addUsage(usage, retry.usage);
      settled[index] = decideAfterRetry(place, answer, bareAnswer(retry.text), locale, reference);
    }),
  ]);

  const names: (string | null)[] = first.map((name, i) => (i in settled ? settled[i] : name));
  const rejected = indexed
    .filter(({ index }) => !(index in settled))
    .map(({ place, index }) => ({
      place,
      index,
      why: checkAnswer(first[index], place, locale, reference),
    }))
    .filter((r): r is { place: PlaceInput; index: number; why: string } => r.why !== null);
  if (!rejected.length) return { names, usage };

  const { text, usage: u } = await ask(
    namesPrompt(
      rejected.map((r) => r.place),
      locale,
      rejected.map((r) => retryNote(r.place, first[r.index], r.why, locale, reference)),
    ),
    TOKENS_PER_NAME * rejected.length,
  );
  addUsage(usage, u);
  const got = parseLines(text);
  rejected.forEach((r, i) => {
    names[r.index] = decideAfterRetry(r.place, first[r.index], got.get(i) ?? "", locale, reference);
  });
  return { names, usage };
};
