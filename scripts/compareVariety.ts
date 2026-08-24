import {
  buildChain,
  roleOptions,
} from "@/app/(components)/Compare/utils/chainBuilder";
import { states } from "./compareStates.ts";

const SEEDS = 2000;

for (const [label, at, left, right] of states) {
  const options = roleOptions({ left, right, language: "ru", seed: 0, at });
  const texts = new Set<string>();

  for (let seed = 0; seed < SEEDS; seed++) {
    const text = buildChain({ left, right, language: "ru", seed, at });
    if (text) texts.add(text);
  }

  const filled = Object.entries(options).filter(([, count]) => count > 0);
  const ceiling = filled.reduce((total, [, count]) => total * count, 1);

  console.log(`\n=== ${label} ===`);
  console.log(
    `варианты по ролям: ${filled
      .map(([role, count]) => `${role} ${count}`)
      .join(", ")}`,
  );
  const narrow = [...filled].sort((a, b) => a[1] - b[1]).slice(0, 3);

  console.log(`сочетаний звеньев: ${ceiling}`);
  console.log(
    `самые узкие роли: ${narrow.map(([role, count]) => `${role} ${count}`).join(", ")}`,
  );
  console.log(
    `разных строк на ${SEEDS} зёрен: ${texts.size} (сверх сочетаний их множат связки)`,
  );
}
