import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, appendFileSync } from "node:fs";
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
const days = readdirSync(forecasts)
  .flatMap((entry) => {
    const path = join(forecasts, entry);
    if (statSync(path).isDirectory()) {
      return readdirSync(path)
        .filter((f) => /^d\d+\.txt$/.test(f))
        .map((f) => ({
          id: entry,
          day: f.replace(/\.txt$/, ""),
          forecast: join(path, f),
          audience: existsSync(join(path, "audience.txt")) ? join(path, "audience.txt") : null,
        }));
    }
    if (entry.endsWith(".txt")) return [{ id: entry.replace(/\.txt$/, ""), day: null, forecast: path }];
    return [];
  })
  .filter(({ id }) => !wanted || wanted.some((w) => id === w || id.startsWith(`${w}-`)))
  .sort((a, b) => a.id.localeCompare(b.id) || (a.day ?? "").localeCompare(b.day ?? "", undefined, { numeric: true }));
if (values.reverse) days.reverse();
const classes = [...new Set(days.map((d) => d.id))];

const variants = [
  { name: "plain", template: "generate-plain", role: null },
  { name: "worse", template: "generate-role", role: "worse" },
  { name: "better", template: "generate-role", role: "better" },
];

const filesOf = ({ id, day }) => {
  const dir = day ? join(values.out, id, day) : join(values.out, id);
  return variants.flatMap((v) =>
    Array.from({ length: Number(values.sessions) }, (_, i) => ({ v, dir, file: join(dir, `${v.name}-s${i + 1}.md`) })),
  );
};
const ready = (file) => existsSync(file) && /^\d+\. /m.test(readFileSync(file, "utf8"));

const queue = [];
for (const d of days) {
  for (const f of filesOf(d)) {
    if (ready(f.file)) continue;
    queue.push({ id: d.day ? `${d.id}/${d.day}` : d.id, forecast: d.forecast, audience: d.audience, ...f });
  }
}

const log = join(values.out, "batch.log");
mkdirSync(values.out, { recursive: true });
console.log(`classes ${classes.length}, forecasts ${days.length}, sessions to run ${queue.length}`);

let done = 0;
let failed = 0;
let limitHit = "";
const started = Date.now();

const runOne = ({ id, forecast, audience, v, dir, file }) =>
  new Promise((resolve) => {
    mkdirSync(dir, { recursive: true });
    const args = [join(here, "run.mjs"), v.template, "--forecast", forecast, "--out", file];
    if (v.role) args.push("--role", v.role);
    if (audience) args.push("--audience", audience);
    const child = spawn("node", args, { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    child.stderr.on("data", (d) => (err += d));
    child.on("close", (code) => {
      if (code === 0) done++;
      else {
        failed++;
        const limit = err.match(/hit your [^\n]*?limit[^\n]*/i);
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
const complete = classes.filter((id) => days.filter((d) => d.id === id).every((d) => filesOf(d).every((f) => ready(f.file))));
console.log(`classes complete ${complete.length} of ${classes.length}`);
const incomplete = classes.filter((id) => !complete.includes(id));
if (incomplete.length) console.log(`incomplete: ${incomplete.join(" ")}`);
if (limitHit) {
  console.log(`stopped on limit: ${limitHit}`);
  process.exit(3);
}
