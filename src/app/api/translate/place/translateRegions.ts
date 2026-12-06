import { checkRegion, fixTwins } from "./checks";
import { parseLines, regionsPrompt } from "./prompt";
import type { AskModel, Locale, Reference, RegionInput, Usage } from "./types";

const TOKENS_PER_REGION = 32;

export type RegionsResult = { names: (string | null)[]; usage: Usage };

export const translateRegions = async (
  regions: RegionInput[],
  locale: Locale,
  reference: Reference,
  ask: AskModel,
): Promise<RegionsResult> => {
  const usage: Usage = { prompt: 0, completion: 0 };
  if (!regions.length) return { names: [], usage };

  const first = await ask(
    regionsPrompt(regions, locale, reference),
    TOKENS_PER_REGION * regions.length,
  );
  usage.prompt += first.usage.prompt;
  usage.completion += first.usage.completion;
  const got = parseLines(first.text);
  const answers = regions.map((_, i) => got.get(i) ?? "");
  const names: (string | null)[] = [...answers];

  const rejected = regions
    .map((region, index) => ({
      region,
      index,
      why: checkRegion(answers[index], region, locale, reference),
    }))
    .filter((r): r is { region: RegionInput; index: number; why: string } => r.why !== null);
  if (!rejected.length) return { names, usage };

  const second = await ask(
    regionsPrompt(
      rejected.map((r) => r.region),
      locale,
      reference,
      rejected.map((r) => `your answer «${answers[r.index]}» was rejected: ${r.why}`),
    ),
    TOKENS_PER_REGION * rejected.length,
  );
  usage.prompt += second.usage.prompt;
  usage.completion += second.usage.completion;
  const got2 = parseLines(second.text);
  rejected.forEach((r, i) => {
    const answer = fixTwins(got2.get(i) ?? "", locale);
    names[r.index] = checkRegion(answer, r.region, locale, reference) ? null : answer;
  });
  return { names, usage };
};
