import { spawn } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";

const here = dirname(import.meta.filename);

const { values } = parseArgs({
  options: {
    season: { type: "string" },
    out: { type: "string" },
    lang: { type: "string", default: "uk,ru" },
    kinds: { type: "string" },
    jobs: { type: "string", default: "12" },
    sessions: { type: "string", default: "2" },
    template: { type: "string" },
  },
});

if (!values.season || !values.out) {
  console.error(
    "node scripts/dayNote/batch.mjs --season winter|spring|summer|autumn --out <run dir> [--lang uk,ru] [--kinds k02,k17-c4] [--jobs 12] [--sessions 2] [--template answer-kin]",
  );
  process.exit(2);
}

const wanted = values.kinds ? values.kinds.split(",") : null;
const langs = values.lang.split(",");
const sessions = Number(values.sessions);
const ready = (file) => existsSync(file) && readFileSync(file, "utf8").trim().length > 0;
const lines = (file) => readFileSync(file, "utf8").split("\n").map((l) => l.trim()).filter(Boolean);

const units = [];
for (const lang of langs) {
  const base = join(here, "examples", lang, values.season);
  if (!existsSync(base)) {
    console.error(`no examples for ${lang} ${values.season}: ${base}`);
    process.exit(2);
  }
  const classes = readdirSync(base)
    .filter((c) => /^k\d+-c\d+$/.test(c))
    .filter((c) => !wanted || wanted.some((w) => c === w || c.startsWith(`${w}-`)))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  for (const cls of classes) {
    const dir = join(base, cls);
    const promptFile = join(dir, "prompt.txt");
    const classTemplate = existsSync(promptFile) ? readFileSync(promptFile, "utf8").trim() : "answer";
    const template = values.template ?? classTemplate;
    const questions = lines(join(dir, "questions.txt"));
    const days = readdirSync(dir)
      .filter((f) => /^d\d+\.txt$/.test(f))
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    for (const day of days) {
      questions.forEach((question, qi) => {
        for (let s = 1; s <= sessions; s++) {
          units.push({
            lang,
            cls,
            template,
            example: join(dir, day),
            question,
            file: join(values.out, lang, cls, day.replace(/\.txt$/, ""), `q${qi + 1}-s${s}.md`),
          });
        }
      });
    }
  }
}

const queue = units.filter((u) => !ready(u.file));
const log = join(values.out, "batch.log");
mkdirSync(values.out, { recursive: true });
const classKeys = [...new Set(units.map((u) => `${u.lang}/${u.cls}`))];
console.log(`classes ${classKeys.length}, sessions ${units.length}, to run ${queue.length}`);

let done = 0;
let failed = 0;
let limitHit = "";
const started = Date.now();

const runOne = (u) =>
  new Promise((resolve) => {
    mkdirSync(dirname(u.file), { recursive: true });
    const args = [join(here, "run.mjs"), "--lang", u.lang, "--example", u.example, "--question", u.question, "--template", u.template, "--out", u.file];
    const child = spawn("node", args, { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    child.stderr.on("data", (d) => (err += d));
    child.on("close", (code) => {
      if (code === 0) done++;
      else {
        failed++;
        const limit = err.match(/[^\n]*(hit your|usage limit|rate limit)[^\n]*/i);
        if (limit) limitHit = limit[0].trim();
        appendFileSync(log, `${new Date().toISOString()} ${u.file} exit ${code} ${err.slice(0, 300).replace(/\s+/g, " ")}\n`);
      }
      resolve();
    });
  });

const workers = Array.from({ length: Number(values.jobs) }, async () => {
  while (queue.length && !limitHit) {
    await runOne(queue.shift());
    if ((done + failed) % 20 === 0) {
      console.log(`done ${done}, failed ${failed}, left ${queue.length}, ${Math.round((Date.now() - started) / 1000)}s`);
    }
  }
});

await Promise.all(workers);
console.log(`finished: done ${done}, failed ${failed}, left ${queue.length}, ${Math.round((Date.now() - started) / 1000)}s`);
const complete = classKeys.filter((k) => units.filter((u) => `${u.lang}/${u.cls}` === k).every((u) => ready(u.file)));
console.log(`classes complete ${complete.length} of ${classKeys.length}`);
const incomplete = classKeys.filter((k) => !complete.includes(k));
if (incomplete.length) console.log(`incomplete: ${incomplete.join(" ")}`);
if (limitHit) {
  console.log(`stopped on limit, reset as the message says: ${limitHit}`);
  process.exit(3);
}
if (failed) process.exit(1);
