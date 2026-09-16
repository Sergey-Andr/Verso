import { readFileSync } from "node:fs";

const FILE = "docs/Implementation Details/Compare Winter Thoughts.md";

const source = readFileSync(FILE, "utf8");
const kinds = source.split(/^## Вид /m).slice(1);

let thoughts = 0;
let holes = 0;

for (const block of kinds) {
  const kind = block.split("\n")[0].trim();
  const head = block.split("### Класс ")[0];
  const closedForKind = new Set(
    [...head.matchAll(/\*\*(\d+)\./g)].map((m) => Number(m[1])),
  );
  const classes = block.split(/^### Класс /m).slice(1);

  let written = 0;
  let declared = 0;

  for (const classBlock of classes) {
    const klass = classBlock.split("\n")[0].trim();
    const body = classBlock.split("\n").slice(1).join("\n").split("\n## ")[0];
    const cells = new Map<number, string>();
    let last = 0;

    for (const line of body.split("\n")) {
      const numbered = line.match(/^(\d+)\.\s+(.*)$/);
      if (numbered) {
        last = Number(numbered[1]);
        cells.set(last, numbered[2]);
      } else if (line.startsWith("    ") && last) {
        cells.set(last, `${cells.get(last)} ${line.trim()}`);
      }
    }

    for (let question = 1; question <= 30; question++) {
      if (closedForKind.has(question)) {
        if (cells.has(question)) {
          console.log(
            `дважды закрыт: ${kind} / ${klass} — вопрос ${question} закрыт на уровне вида`,
          );
        }
        continue;
      }
      const cell = cells.get(question);
      if (cell === undefined) {
        holes += 1;
        console.log(`дыра: ${kind} / ${klass} — вопрос ${question}`);
      } else if (cell.startsWith("—")) {
        declared += 1;
      } else {
        written += 1;
        thoughts += 1;
      }
    }
  }

  const cells = classes.length * 30;
  console.log(
    `${kind}: классов ${classes.length}, ячеек ${cells}, ` +
      `закрыто видом ${closedForKind.size * classes.length}, ` +
      `мыслей ${written}, объявлено пусто ${declared}`,
  );
}

console.log(`\nвсего мыслей ${thoughts}, незаполненных ячеек ${holes}`);
