import fs from "node:fs";
import path from "node:path";

const [hitsFile, kArg = "1", keepArg = "0.6"] = process.argv.slice(2);
if (!hitsFile) {
  console.error("usage: node scripts/dayNote/variety.mjs <hits.json from coverage DUMP> [top situations K] [share of pairs kept]");
  process.exit(1);
}
const K = Number(kArg);
const KEEP = Number(keepArg);
const exDir = path.join(path.dirname(new URL(import.meta.url).pathname), "examples", "ru");
const pairs = Object.fromEntries(
  fs.readdirSync(exDir).filter((d) => d.startsWith("s")).map((d) => {
    const ex = fs.readdirSync(path.join(exDir, d)).filter((f) => /^d\d+\.txt$/.test(f)).length;
    const q = fs.readFileSync(path.join(exDir, d, "questions.txt"), "utf8").split("\n").filter(Boolean).length;
    return [d, ex * q];
  }),
);
const hits = JSON.parse(fs.readFileSync(hitsFile, "utf8"));
const freq = {};
hits.forEach((d) => d.hits.forEach((s) => (freq[s] = (freq[s] || 0) + 1)));
const months = {};
hits.forEach((d) => (months[`${d.city} ${d.date.slice(0, 7)}`] ||= []).push(d));
const records = (s) => Math.floor((pairs[s] ?? 0) * KEEP);
let repeats = 0;
const short = {};
for (const days of Object.values(months)) {
  const used = {};
  days.sort((a, b) => a.date.localeCompare(b.date)).forEach((d) => {
    const top = [...d.hits].sort((a, b) => freq[a] - freq[b]).slice(0, K);
    const free = top.filter((s) => (used[s] || 0) < records(s));
    if (!free.length) {
      repeats++;
      top.forEach((s) => (short[s] = (short[s] || 0) + 1));
      return;
    }
    const s = free.reduce((a, b) => (records(b) - (used[b] || 0) > records(a) - (used[a] || 0) ? b : a));
    used[s] = (used[s] || 0) + 1;
  });
}
console.log(`days ${hits.length}, repeat days ${repeats} (${((100 * repeats) / hits.length).toFixed(1)} %), K ${K}, kept ${KEEP}`);
console.log(Object.entries(short).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([s, n]) => `${s}:${n}`).join(" "));
