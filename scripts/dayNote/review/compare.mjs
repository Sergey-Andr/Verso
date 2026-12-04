import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { match, numbersOf, readSelected } from "../selection.mjs";

const args = process.argv.slice(2);
const outDir = args.shift();
const classes = args.shift()?.split(",");
const columns = args.map((a) => {
  const [dir, template, label] = a.split("::");
  return { dir, template, label };
});
if (!outDir || !classes?.length || columns.length < 2) {
  console.error(
    "node scripts/dayNote/review/compare.mjs <out dir> <kNN-cM,kNN-cM> <run dir>::<template>::<label> <run dir>::<template>::<label> ...",
  );
  process.exit(2);
}

const here = dirname(import.meta.filename);
const root = join(here, "..", "..", "..");
const season = "winter";
const sortNum = (a, b) => a.localeCompare(b, "en", { numeric: true });
const LANGS = [
  { id: "uk", name: "Українська" },
  { id: "ru", name: "Русский" },
];

const article = readFileSync(join(root, "docs/Implementation Details/Day Note Winter.md"), "utf8");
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

const data = { langs: [] };
for (const lang of LANGS) {
  const out = { id: lang.id, name: lang.name, classes: [] };
  for (const id of classes) {
    const examples = join(root, "scripts/dayNote/examples", lang.id, season, id);
    const days = readdirSync(examples).filter((d) => /^d\d+\.txt$/.test(d)).sort(sortNum);
    const questions = readFileSync(join(examples, "questions.txt"), "utf8").split("\n").map((l) => l.trim()).filter(Boolean);
    const cls = {
      id,
      kind: titles[id.split("-")[0]],
      title: titles[id].title,
      days: days.map((d) => ({ id: d.replace(/\.txt$/, ""), text: readFileSync(join(examples, d), "utf8").trim() })),
      columns: [],
    };
    for (const col of columns) {
      const task = readFileSync(join(root, "scripts/dayNote/prompts", `${col.template}-${lang.id}.md`), "utf8").trim();
      const selFile = join(col.dir, "selected", lang.id, `${id}.txt`);
      const { thoughts } = existsSync(selFile) ? readSelected(selFile) : { thoughts: [] };
      let records = 0;
      let withNumber = 0;
      const shown = thoughts.map((t) => ({
        label: t.label,
        variants: t.variants.map((v) => {
          const answer = readFileSync(join(col.dir, lang.id, id, v.day, `${v.file}.md`), "utf8");
          const numbers = numbersOf(join(examples, `${v.day}.txt`));
          const m = match(v.text, answer, numbers);
          if (!m.ok) throw new Error(`${col.label} ${lang.id} ${id} ${v.day}/${v.file}: run check-selected first`);
          records++;
          if (/\{\{\w+\}\}/.test(v.text)) withNumber++;
          return {
            source: `${v.day}/${v.file}`,
            question: v.question,
            parts: v.text
              .split(/(\{\{\w+\}\})/)
              .filter(Boolean)
              .map((p) => {
                const place = p.match(/^\{\{(\w+)\}\}$/);
                return place ? { place: place[1], value: numbers[place[1]] ?? "?" } : { text: p };
              }),
            answer: m.answer,
          };
        }),
      }));
      const raw = [];
      for (const d of cls.days) {
        const qs = [];
        questions.forEach((q, qi) => {
          const answers = [1, 2, 3]
            .map((s) => join(col.dir, lang.id, id, d.id, `q${qi + 1}-s${s}.md`))
            .filter((f) => existsSync(f))
            .map((f) => readFileSync(f, "utf8").trim());
          if (answers.length) qs.push({ question: q, answers });
        });
        if (qs.length) raw.push({ day: d.id, questions: qs });
      }
      cls.columns.push({ label: col.label, task, thoughts: shown, records, withNumber, raw });
    }
    out.classes.push(cls);
  }
  data.langs.push(out);
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "data.json"), JSON.stringify(data));
const summary = data.langs.flatMap((l) =>
  l.classes.map((c) => `${l.id} ${c.id}: ${c.columns.map((col) => `${col.label} ${col.thoughts.length}/${col.records}`).join(" | ")}`),
);
console.log(summary.join("\n"));
