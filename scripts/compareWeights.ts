import {
  CHAIN_EDGE,
  chainParts,
} from "@/app/(components)/Compare/utils/chainBuilder";
import { states } from "./compareStates.ts";

const DAYS = 90;

const edge = Number(process.argv[2] ?? CHAIN_EDGE);

console.log(`острота веса: ${edge}, дней подряд: ${DAYS}`);

for (const [label, at, left, right] of states) {
  const seen = new Map<string, number>();
  let texts = 0;

  for (let day = 0; day < DAYS; day++) {
    const parts = chainParts({
      left,
      right,
      language: "ru",
      seed: day,
      at,
      edge,
    });
    if (!parts.length) continue;
    texts += 1;
    for (const part of parts) seen.set(part, (seen.get(part) ?? 0) + 1);
  }

  const top = [...seen.entries()].sort((a, b) => b[1] - a[1])[0];

  console.log(
    `${label}: разных кусков ${seen.size}, самый частый ${top ? top[1] : 0} из ${texts}` +
      `${top ? ` — «${top[0]}»` : ""}`,
  );
}
