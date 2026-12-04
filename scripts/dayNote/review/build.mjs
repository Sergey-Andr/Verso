import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { match, numbersOf, readSelected } from "../selection.mjs";

const [, , runDir, outPath, ...only] = process.argv;
if (!runDir || !outPath) {
  console.error("node scripts/dayNote/review/build.mjs <run dir> <out.html> [kNN | kNN-cM ...]");
  process.exit(2);
}

const here = dirname(import.meta.filename);
const root = join(here, "..", "..", "..");
const season = basename(runDir).split("-")[0];
const Season = season[0].toUpperCase() + season.slice(1);
const SEASON_NAME = { winter: "Зима", spring: "Весна", summer: "Лето", autumn: "Осень" }[season];
const LANG_NAME = { uk: "Украинский", ru: "Русский", en: "Английский" };
const runDate = basename(runDir).slice(season.length + 1);

const article = readFileSync(join(root, `docs/Implementation Details/Day Note ${Season}.md`), "utf8");
const classesBlock = article.split(/^## Классы погоды$/m)[1].split(/^## /m)[0];
const titles = {};
let kind = 0;
for (const line of classesBlock.split("\n")) {
  const k = line.match(/^\*\*(\d+)\.\s+(.+?)\.\*\*/);
  if (k) {
    kind = Number(k[1]);
    titles[`k${String(kind).padStart(2, "0")}`] = k[2];
    continue;
  }
  const c = line.match(/^(\d+)\.\s+(.+?)\s+\(([^)]*)\)/);
  if (c && kind) titles[`k${String(kind).padStart(2, "0")}-c${c[1]}`] = { title: c[2], months: c[3] };
}

const sortNum = (a, b) => a.localeCompare(b, "en", { numeric: true });
const langs = readdirSync(join(runDir, "selected")).sort((a, b) => ["uk", "ru", "en"].indexOf(a) - ["uk", "ru", "en"].indexOf(b));
const data = { season: SEASON_NAME, run: runDate, langs: [] };
let records = 0;
for (const lang of langs) {
  const classes = [];
  for (const f of readdirSync(join(runDir, "selected", lang)).filter((f) => f.endsWith(".txt")).sort(sortNum)) {
    const id = f.replace(/\.txt$/, "");
    if (only.length && !only.some((o) => id === o || id.startsWith(`${o}-`))) continue;
    const examples = join(root, "scripts/dayNote/examples", lang, season, id);
    const days = readdirSync(examples).filter((d) => /^d\d+\.txt$/.test(d)).sort(sortNum);
    const questions = readFileSync(join(examples, "questions.txt"), "utf8").split("\n").map((l) => l.trim()).filter(Boolean);
    const { thoughts } = readSelected(join(runDir, "selected", lang, f));
    const meta = titles[id];
    if (!meta) throw new Error(`${id} is not in Day Note ${Season}.md`);
    classes.push({
      id,
      kind: titles[id.split("-")[0]],
      title: meta.title,
      months: meta.months,
      days: days.map((d) => ({ id: d.replace(/\.txt$/, ""), text: readFileSync(join(examples, d), "utf8").trim() })),
      questions,
      thoughts: thoughts.map((t) => ({
        label: t.label,
        variants: t.variants.map((v) => {
          const answer = readFileSync(join(runDir, lang, id, v.day, `${v.file}.md`), "utf8");
          const numbers = numbersOf(join(examples, `${v.day}.txt`));
          const m = match(v.text, answer, numbers);
          if (!m.ok) throw new Error(`${lang} ${id} ${v.day}/${v.file}: run check-selected first`);
          records++;
          return {
            source: `${v.day}/${v.file}`,
            day: v.day,
            question: v.question,
            parts: v.text.split(/(\{\{\w+\}\})/).filter(Boolean).map((p) => {
              const place = p.match(/^\{\{(\w+)\}\}$/);
              return place ? { place: place[1], value: numbers[place[1]] ?? "?" } : { text: p };
            }),
            answer: m.answer,
          };
        }),
      })),
    });
  }
  if (classes.length) data.langs.push({ id: lang, name: LANG_NAME[lang] ?? lang, classes });
}

const template = readFileSync(join(here, "template.html"), "utf8");
const json = JSON.stringify(data).replace(/</g, "\\u003c");
writeFileSync(outPath, template.replace("/*DATA*/null", json));
console.log(`languages ${data.langs.length}, classes ${data.langs.reduce((s, l) => s + l.classes.length, 0)}, records ${records}`);
