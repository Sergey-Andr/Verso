import { checkAnswer, fixTwins } from "./checks";
import { nameFrom, promptFor } from "./prompt";
import { lev, soundSimilarity } from "./sound";
import type { AskModel, Locale, PlaceInput, Reference } from "./types";

export const WORSE_SOUND_MARGIN = 0.1;

export type PlaceOutcome =
  | { kind: "accepted"; name: string }
  | { kind: "kept-first"; name: string }
  | { kind: "retried"; name: string }
  | { kind: "source"; reason: string };

export const translatePlace = async (
  place: PlaceInput,
  locale: Locale,
  reference: Reference,
  ask: AskModel,
): Promise<PlaceOutcome> => {
  const messages = promptFor(place, locale, reference);
  const firstText = await ask(messages);
  const first = nameFrom(firstText);
  const why = checkAnswer(first, place, locale, reference);
  if (!why) return { kind: "accepted", name: first };

  const secondText = await ask([
    ...messages,
    { role: "assistant", content: firstText },
    { role: "user", content: `Rejected: ${why}. Answer again in the same JSON format.` },
  ]);
  const second = fixTwins(nameFrom(secondText), locale);
  const why2 = checkAnswer(second, place, locale, reference, false);
  const onlyFamous = checkAnswer(first, place, locale, reference, false) === null;

  if (onlyFamous && !why2) {
    const worse =
      soundSimilarity(place.name, second) < soundSimilarity(place.name, first) - WORSE_SOUND_MARGIN;
    if (worse) return { kind: "source", reason: `«${second}» sounds less like the place than «${first}»` };
  }
  if (onlyFamous && (why2 || lev(first.toLowerCase(), second.toLowerCase()) <= 1))
    return { kind: "kept-first", name: first };
  if (why2) return { kind: "source", reason: why2 };
  return { kind: "retried", name: second };
};
