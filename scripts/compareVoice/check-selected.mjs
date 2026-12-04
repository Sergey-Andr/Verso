import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const [, , runDir, ...only] = process.argv;
const sel = join(runDir, "selected");
const source = { "в любой паре": "plain", "где хуже": "worse", "где лучше": "better" };
let bad = 0;
let total = 0;
for (const f of readdirSync(sel).filter((f) => f.endsWith(".txt")).sort()) {
  const id = f.replace(/\.txt$/, "");
  if (only.length && !only.some((o) => id === o || id.startsWith(`${o}-`))) continue;
  let block = null;
  for (const line of readFileSync(join(sel, f), "utf8").split("\n")) {
    const m = line.match(/^\[(.+)\]$/);
    if (m) {
      block = m[1];
      continue;
    }
    if (!line.trim()) continue;
    total++;
    const variant = source[block];
    const classDir = join(runDir, id);
    const dayDirs = readdirSync(classDir)
      .filter((d) => /^d\d+$/.test(d) && statSync(join(classDir, d)).isDirectory())
      .map((d) => join(classDir, d));
    const pool = (dayDirs.length ? dayDirs : [classDir])
      .flatMap((dir) => [1, 2, 3].map((s) => join(dir, `${variant}-s${s}.md`)))
      .map((file) => (existsSync(file) ? readFileSync(file, "utf8") : ""))
      .join("\n")
      .split("\n")
      .map((l) => l.replace(/^\d+\.\s*/, "").trim());
    if (!pool.includes(line.trim())) {
      bad++;
      console.log(`${id} [${block}] not found: ${line}`);
    }
  }
}
console.log(`checked ${total}, not found ${bad}`);
process.exit(bad ? 1 : 0);
