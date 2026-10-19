import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, statSync, appendFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";

const here = dirname(import.meta.filename);

const { values } = parseArgs({
  options: {
    classes: { type: "string" },
    out: { type: "string" },
    jobs: { type: "string", default: "12" },
    sessions: { type: "string", default: "3" },
    reverse: { type: "boolean", default: false },
    season: { type: "string", default: "winter" },
  },
});

if (!values.out) {
  console.error("node scripts/compareVoice/batch.mjs --out <dir> [--season winter|spring] [--classes k07,k08-c2] [--jobs 12] [--sessions 3]");
  process.exit(2);
}

const forecasts = join(here, "forecasts", values.season);
if (!existsSync(forecasts)) {
  console.error(`no forecasts for season ${values.season}: ${forecasts}`);
  process.exit(2);
}
const wanted = values.classes ? values.classes.split(",") : null;
const classes = readdirSync(forecasts)
  .filter((f) => f.endsWith(".txt"))
  .map((f) => f.replace(/\.txt$/, ""))
  .filter((id) => !wanted || wanted.some((w) => id === w || id.startsWith(`${w}-`)))
  .sort();
if (values.reverse) classes.reverse();

const variants = [
  { name: "plain", template: "generate-plain", role: null },
  { name: "worse", template: "generate-role", role: "worse" },
  { name: "better", template: "generate-role", role: "better" },
];

const queue = [];
for (const id of classes) {
  for (const v of variants) {
    for (let s = 1; s <= Number(values.sessions); s++) {
      const dir = join(values.out, id);
      const file = join(dir, `${v.name}-s${s}.md`);
      if (existsSync(file) && statSync(file).size > 0) continue;
      queue.push({ id, v, dir, file });
    }
  }
}

const log = join(values.out, "batch.log");
mkdirSync(values.out, { recursive: true });
console.log(`classes ${classes.length}, sessions to run ${queue.length}`);

let done = 0;
let failed = 0;
let limitHit = "";
const started = Date.now();

const runOne = ({ id, v, dir, file }) =>
  new Promise((resolve) => {
    mkdirSync(dir, { recursive: true });
    const args = [join(here, "run.mjs"), v.template, "--forecast", join(forecasts, `${id}.txt`), "--out", file];
    if (v.role) args.push("--role", v.role);
    const child = spawn("node", args, { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    child.stderr.on("data", (d) => (err += d));
    child.on("close", (code) => {
      if (code === 0) done++;
      else {
        failed++;
        const limit = err.match(/hit your (?:session|usage|weekly)? ?limit[^\n]*/i);
        if (limit) limitHit = limit[0].trim();
        appendFileSync(log, `${new Date().toISOString()} ${id} ${v.name} ${file} exit ${code} ${err.slice(0, 300).replace(/\s+/g, " ")}\n`);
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
if (limitHit) {
  console.log(`stopped on limit: ${limitHit}`);
  process.exit(3);
}
