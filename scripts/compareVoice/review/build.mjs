import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [, , runDate, outPath, season = "Winter"] = process.argv;
if (!runDate || !outPath) {
  console.error("usage: node build.mjs <run date as in the source line, e.g. «11 октября 2026»> <out.html> [Winter|Spring]");
  process.exit(2);
}

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..", "..");
const winter = readFileSync(join(root, `docs/Implementation Details/Compare ${season}.md`), "utf8");
const thoughts = readFileSync(join(root, `docs/Implementation Details/Compare ${season} Thoughts.md`), "utf8");

const kindsBlock = winter.split(/^## Виды .+ погоды$/m)[1].split("\n## ")[0];
const kindNames = [...kindsBlock.matchAll(/^(?:\d+\.\s+)?\*\*(.+?)\.\*\*/gm)].map((m) => m[1]);

const MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
function dayOf(text) {
  const m = text.match(/^(\d{1,2})\s.*?([а-я]+)\s(\d{4})/);
  const month = m ? MONTHS.indexOf(m[2]) : -1;
  if (month < 0) throw new Error(`no date in «${text}»`);
  return Number(m[3]) * 10000 + (month + 1) * 100 + Number(m[1]);
}
const runDay = dayOf(runDate);

const blockKey = { "В любой паре": "a", "Где сегодня хуже": "w", "Где сегодня лучше": "b" };
const kinds = [];
let total = 0;
for (const section of thoughts.split(/^## Вид «/m).slice(1)) {
  const name = section.slice(0, section.indexOf("»"));
  const index = kindNames.indexOf(name);
  if (index < 0) throw new Error(`kind «${name}» is not in Compare ${season}.md`);
  const id = `k${String(index + 1).padStart(2, "0")}`;
  const classes = [];
  for (const part of section.split(/^### Класс /m).slice(1)) {
    const head = part.split("\n")[0].match(/^(\d+)\.\s*(.+)$/);
    const source = part.match(/^Записи (.+?): прогноз, данный сессиям, — ((?:«[^«»]+»(?:, )?)+)\. /m);
    if (!source || dayOf(source[1]) < runDay) continue;
    const forecasts = [...source[2].matchAll(/«([^«»]+)»/g)].map((m) => m[1]);
    const cls = { id: `c${head[1]}`, title: head[2].trim(), forecasts, a: [], w: [], b: [] };
    let block = null;
    for (const line of part.split("\n")) {
      const b = line.match(/^\*\*(.+)\*\*$/);
      if (b) {
        block = blockKey[b[1]] ?? null;
        continue;
      }
      const r = line.match(/^\d+\.\s+(.+)$/);
      if (r && block) {
        const tag = r[1].match(/^(.*?)\s*\*\(при: (.+)\)\*$/);
        cls[block].push(tag ? tag[1] : r[1].trim());
        (cls.when ??= {})[`${block}-${cls[block].length}`] = tag ? tag[2] : undefined;
        total++;
      }
    }
    classes.push(cls);
  }
  if (classes.length) kinds.push({ id, name, classes });
}
kinds.sort((x, y) => x.id.localeCompare(y.id));

const template = readFileSync(join(here, "template.html"), "utf8");
const data = JSON.stringify({ run: runDate, season, kinds }).replace(/</g, "\\u003c");
const title = { Winter: "Зимние записи на чтение", Spring: "Весенние записи на чтение" }[season];
writeFileSync(outPath, template.replace("<title>Зимние записи на чтение</title>", `<title>${title}</title>`).replace("/*DATA*/null", data));
console.log(`kinds ${kinds.length}, classes ${kinds.reduce((s, k) => s + k.classes.length, 0)}, records ${total}`);
