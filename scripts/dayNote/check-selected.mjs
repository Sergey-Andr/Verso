import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { PLACES, match, numbersOf, readSelected } from "./selection.mjs";

const [, , runDir, ...only] = process.argv;
if (!runDir) {
  console.error("node scripts/dayNote/check-selected.mjs <run dir> [kNN | kNN-cM ...]");
  process.exit(2);
}

const here = dirname(import.meta.filename);
const season = basename(runDir).split("-")[0];
const MAX = 140;
const BANNED = /[:—–]|\s-\s|зябк|мерзлякуват|слоями|шарами|колотун|перебежк|перебіжк|прихват|прихоп/i;

let bad = 0;
let variants = 0;
let thoughtsTotal = 0;
const summary = [];
const langs = existsSync(join(runDir, "selected")) ? readdirSync(join(runDir, "selected")) : [];
for (const lang of langs.sort()) {
  const selDir = join(runDir, "selected", lang);
  for (const f of readdirSync(selDir).filter((f) => f.endsWith(".txt")).sort((a, b) => a.localeCompare(b, "en", { numeric: true }))) {
    const cls = f.replace(/\.txt$/, "");
    if (only.length && !only.some((o) => cls === o || cls.startsWith(`${o}-`))) continue;
    const examples = join(here, "examples", lang, season, cls);
    const questionsFile = join(examples, "questions.txt");
    const questions = existsSync(questionsFile) ? readFileSync(questionsFile, "utf8").split("\n").map((l) => l.trim()).filter(Boolean) : [];
    const fail = (msg) => {
      bad++;
      console.log(`${lang} ${cls}: ${msg}`);
    };
    const { thoughts, unreadable } = readSelected(join(selDir, f));
    unreadable.forEach((line) => fail(`unreadable line: ${line}`));
    for (const t of thoughts) {
      for (const v of t.variants) {
        variants++;
        const id = `${v.day}/${v.file}`;
        if (questions[v.q - 1] !== v.question) fail(`${id} question is «${questions[v.q - 1]}», not «${v.question}»`);
        const banned = v.text.match(BANNED);
        if (banned) fail(`${id} «${banned[0].trim()}» is not taken by form: ${v.text}`);
        for (const place of v.text.match(/\{\{(\w+)\}\}/g) ?? []) if (!PLACES.has(place.slice(2, -2))) fail(`${id} unknown place ${place}`);
        const source = join(runDir, lang, cls, v.day, `${v.file}.md`);
        const answer = existsSync(source) ? readFileSync(source, "utf8") : "";
        if (!answer.trim()) {
          fail(`${id} no answer at ${source}`);
          continue;
        }
        const m = match(v.text, answer, numbersOf(join(examples, `${v.day}.txt`)));
        if (!m.ok) {
          fail(`${id} word «${m.missing}» not in the answer in this order: ${v.text}`);
          continue;
        }
        if (m.filled.length > MAX) fail(`${id} ${m.filled.length} characters with the example's numbers, more than ${MAX}: ${m.filled}`);
      }
    }
    thoughts.forEach((t, i) => {
      const ids = t.variants.map((v) => `${v.day}/${v.file}`);
      if (t.n !== i + 1) fail(`thought ${t.n} out of order`);
      if (ids.length < 1 || ids.length > 2) fail(`thought ${t.n} has ${ids.length} variants`);
      if (new Set(ids).size !== ids.length) fail(`thought ${t.n} takes both variants from one answer`);
    });
    thoughtsTotal += thoughts.length;
    const two = thoughts.filter((t) => t.variants.length === 2).length;
    summary.push(`${lang} ${cls}: thoughts ${thoughts.length}, with a second variant ${two}`);
    if (thoughts.length < 5) fail(`${thoughts.length} thoughts, fewer than 5`);
  }
}
console.log(summary.join("\n"));
console.log(`checked ${variants} variants in ${thoughtsTotal} thoughts, problems ${bad}`);
process.exit(bad ? 1 : 0);
