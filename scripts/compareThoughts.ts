import { readFileSync } from "node:fs";

const FILE = "docs/Implementation Details/Compare Winter Thoughts.md";

const QUESTIONS: Record<number, string> = {
  1: "что со мной будет если выйти как есть",
  2: "что надеть и что взять",
  3: "стоит ли выходить вообще",
  4: "в какой час это терпимо",
  5: "что будет дальше к вечеру ночью завтра",
  6: "чем заняться раз погода такая",
  7: "что сделать по хозяйству пока так",
  8: "что с дорогой",
  9: "о ком позаботиться кроме себя",
  10: "чего сегодня можно не делать",
  11: "что перенести или отменить",
  12: "насколько сегодняшний день обычен для этого места",
  13: "почему между городами такая разница",
  14: "чего опасаться",
  15: "что прямо сейчас у второго города",
  16: "что на улице не так как показывают числа",
  17: "кому из двух сегодня лучше",
  18: "что у вас общего сегодня",
  19: "сходитесь или расходитесь к завтра",
  20: "что у них уже прошло а у нас ещё нет",
  21: "который час у них и чем они сейчас заняты",
  22: "какой это день по счёту",
  23: "что кончилось",
  24: "как быстро меняется день",
  25: "что сегодня не случится хотя ждали",
  26: "какой сегодня день без всякого совета",
  27: "что будут делать все",
  28: "что дастся тяжелее обычного",
  29: "как это будет выглядеть",
  30: "во что это обойдётся",
};

const FORECAST_WORDS = [
  "осадк",
  "облачност",
  "порыв",
  "ощущаемая",
  "ультрафиолет",
  "атмосферн",
];
const SYSTEM_WORDS = [
  "состояни",
  "признак",
  "режим",
  "параметр",
  "активност",
  "звено",
];
const FEELING_WORDS = ["устал", "некомфортн", "самочувстви"];

type Thought = { kind: string; klass: string; question: number; text: string };

const SHARED_VOCABULARY = new Set([
  "минут",
  "минуты",
  "минуту",
  "полчаса",
  "десять",
  "пятнадцать",
  "двадцать",
  "тридцать",
  "первый",
  "сегодня",
]);

const significant = (text: string) =>
  new Set(
    (
      text
        .toLowerCase()
        .replace(/\*\([^)]*\)\*/g, "")
        .match(/[а-яё]{5,}/g) ?? []
    ).filter((word) => !SHARED_VOCABULARY.has(word)),
  );

const source = readFileSync(FILE, "utf8");
const kinds = source.split(/^## Вид /m).slice(1);

const thoughts: Thought[] = [];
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
        thoughts.push({ kind, klass, question, text: cell });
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

console.log(`\nвсего мыслей ${thoughts.length}, незаполненных ячеек ${holes}`);

const forbidden = thoughts.flatMap(({ kind, klass, question, text }) =>
  [...FORECAST_WORDS, ...SYSTEM_WORDS, ...FEELING_WORDS]
    .filter((word) => text.toLowerCase().includes(word))
    .map((word) => `${kind} / ${klass} q${question}: «${word}» — ${text}`),
);
console.log(`\nзапрещённые слова: ${forbidden.length}`);
for (const line of forbidden) console.log(`  ${line}`);

console.log("\nпары мыслей, у которых сошлось больше половины значимых слов:");
let twins = 0;
let tooShort = 0;
for (let i = 0; i < thoughts.length; i++) {
  for (let j = i + 1; j < thoughts.length; j++) {
    const left = significant(thoughts[i].text);
    const right = significant(thoughts[j].text);
    if (Math.min(left.size, right.size) < 4) {
      tooShort += 1;
      continue;
    }
    const shared = [...left].filter((word) => right.has(word)).length;
    if (shared < 3) continue;
    if (shared / Math.min(left.size, right.size) < 0.6) continue;
    twins += 1;
    console.log(
      `  ${thoughts[i].kind} ${thoughts[i].klass} q${thoughts[i].question}  ||  ` +
        `${thoughts[j].kind} ${thoughts[j].klass} q${thoughts[j].question}`,
    );
    console.log(`     ${thoughts[i].text}`);
    console.log(`     ${thoughts[j].text}`);
  }
}
console.log(`пар: ${twins}; пропущено пар, где в одной строке меньше четырёх значимых слов: ${tooShort}`);

const CATEGORY_WORDS = [
  "уличные дела",
  "уличное дело",
  "уличных дел",
  "планы",
  "занятия",
  "мероприят",
  "техник",
  "дела на улице",
];
const RARE_WORDS = [
  "неметь",
  "выстудит",
  "дубеет",
  "сплошняком",
  "вхолостую",
  "пробирало",
  "щиплет",
  "кутаться",
  "шиворот",
  "начисто",
  "зябко",
  "развезет",
  "развезёт",
  "ломить",
];
const PARTICLES =
  /(?<![а-яё])(уже|зато|а то|разве что|всё равно|все равно|аж|да и|тож|хоть)(?![а-яё])/i;
const SPLIT = / — |: /;

const bare = (text: string) => text.replace(/\*\([^)]*\)\*/g, "").trim();
const wordCount = (text: string) => (bare(text).match(/[а-яёa-z0-9]+/gi) ?? []).length;

const LIVE = "src/app/(components)/Compare/utils/kinds.ts";
const SECOND =
  /(?<![а-яё])(ты|теб[еяй]|тво[йяеи])(?![а-яё])|[а-яё]+(ешь|ёшь|ишь)(ся)?(?![а-яё])/i;
const GLUE = /(?<![а-яё])(так что|а то|что аж|зато|правда,|иначе)(?![а-яё])/i;
const TERM =
  /(за|через)\s+(пару|полчаса|\d+|десять|двадцать|пятнадцать|тридцать)|минут\s+через/i;
const THING =
  /(?<![а-яё])(плеч|голов|лиц|нос|ух[аои]|уши|щёк|щек|рук|пальц|ног|шея|шеи|горло|кож|спин|футболк|куртк|шапк|шарф|варежк|перчатк|обув|подошв|ботин|сапог|кроссовк|капюшон|зонт|очк|штор|окн|батаре|одеял|ковёр|ковер|лопат|фар|резин|коляск|асфальт|свитер|ветровк|пуховик|термобель|бель|труб|ключ|замок|шнурк|ступен|бордюр|порог|рукав|ворот|манжет|машин|колёс|колес|лобов|стекл|форточк|подоконник|верёвк|веревк|градусник|сугроб|скребок|санк|сосульк|крыш|ветк|крыльц|тротуар|лестниц|поручн|лавк|шин[аыу]|двери|дверь|печк|термос|санитар)/i;

const CARRIES_BODY = new Set([1, 2, 3, 7, 8, 11, 28]);

const IMPERATIVE =
  /(?<![а-яё])(бери|сними|снимай|позвони|перенеси|переноси|одевайся|одевай|оденься|надень|выходи|выйди|иди|жди|лови|держись|держи|закрой|разверни|вытри|возьми|напиши|скажи|предупреди|передвинь|сдвинь|меняй|доставай|достань|разбей|уложись|накинь|проверь|откопай|отодвинь|вынеси|гуляй|суйся|трогай|ставь|верь)(?![а-яё])/i;
const ADDRESS = new RegExp(`${SECOND.source}|${IMPERATIVE.source}`, "i");

const REGISTER: [string, RegExp, Set<number> | null][] = [
  ["связка «так что»-класса", GLUE, null],
  ["срок от выхода", TERM, CARRIES_BODY],
  ["телесное или предметное", THING, CARRIES_BODY],
];

const share = (list: string[], test: RegExp) =>
  Math.round((list.filter((text) => test.test(text)).length * 100) / list.length);

const live = [...readFileSync(LIVE, "utf8").matchAll(/ru:\s*"([^"]{12,})"/g)]
  .map((m) => m[1])
  .filter((text) => !/\{[a-z]/.test(text));
const mine = thoughts.map(({ text }) => bare(text));
const mineBody = thoughts
  .filter(({ question }) => CARRIES_BODY.has(question))
  .map(({ text }) => bare(text));

console.log(
  `\nрегистр: доля мыслей против доли живых текстов ${LIVE} (${live.length} строк)`,
);
let register = 0;
for (const [name, test, only] of REGISTER) {
  const got = share(only ? mineBody : mine, test);
  const norm = share(live, test);
  const bad = got < norm;
  if (bad) register += 1;
  const scope = only ? " (по вопросам про человека и дорогу)" : "";
  console.log(
    `  ${name}: ${got}% при норме ${norm}%${scope}${bad ? " — ниже нормы" : ""}`,
  );
}
console.log(`признаков ниже нормы: ${register}`);

const DAY_PART = /(к обеду|до обеда|к вечеру|к ночи|к утру|к полудню|под вечер)/i;
const DENIAL = /(не поможет|бесполезн|не спасёт|не спасет|не выручит)/i;
const BODY_QUESTIONS = new Set([1, 28]);

console.log("\nправило 27: срок для человека назван частью суток, а не отсчётом от выхода:");
let clock = 0;
for (const { kind, klass, question, text } of thoughts) {
  if (!BODY_QUESTIONS.has(question)) continue;
  if (!DAY_PART.test(text)) continue;
  clock += 1;
  console.log(`  ${kind} / ${klass} q${question}: ${text}`);
}
console.log(`нарушений: ${clock}`);

console.log("\nправило 31: отрицание стоит раньше предмета, которому отказывают:");
let denials = 0;
for (const { kind, klass, question, text } of thoughts) {
  const hit = text.match(DENIAL);
  if (!hit) continue;
  const before = text.slice(0, hit.index ?? 0);
  if (/[а-яё]{3,}/i.test(before)) continue;
  denials += 1;
  console.log(`  ${kind} / ${klass} q${question}: ${text}`);
}
console.log(`нарушений: ${denials}`);

console.log("\nобращение к одному человеку — доля, а не пол и не потолок:");
{
  const got = share(mine, ADDRESS);
  const norm = share(live, ADDRESS);
  const off = Math.abs(got - norm) > 5;
  console.log(
    `  на «ты» или повелительным: ${got}% при норме ${norm}%${off ? " — мимо нормы" : ""}`,
  );
}

console.log("\nмысль говорит от лица одного из городов:");
{
  const WE = /(?<![а-яё])(нам|у нас|мы|наш[аеиу]?)(?![а-яё])/i;
  const hits = thoughts.filter(({ text }) => WE.test(bare(text)));
  for (const { kind, klass, question, text } of hits) {
    console.log(`  ${kind} / ${klass} q${question}: ${text}`);
  }
  console.log(`  нарушений: ${hits.length}`);
}

console.log("\nразброс связок среди строк, где связка есть:");
{
  const GLUE_WORDS = ["так что", "а то", "что аж", "зато", "правда,", "иначе"];
  const glued = mine.filter((text) =>
    GLUE_WORDS.some((word) => text.toLowerCase().includes(word)),
  );
  for (const word of GLUE_WORDS) {
    const n = glued.filter((text) => text.toLowerCase().includes(word)).length;
    const part = Math.round((n * 100) / glued.length);
    console.log(`  «${word}»: ${n} из ${glued.length} (${part}%)${part > 40 ? " — берёт больше сорока процентов" : ""}`);
  }
}

console.log("\nправила голоса, считаемые по классу:");
let voice = 0;
const classes2 = new Map<string, Thought[]>();
for (const thought of thoughts) {
  const key = `${thought.kind} ${thought.klass}`;
  classes2.set(key, [...(classes2.get(key) ?? []), thought]);
}
for (const [key, list] of classes2) {
  const split = list.filter(({ text }) => SPLIT.test(bare(text))).length;
  const short = list.filter(({ text }) => wordCount(text) < 5).length;
  const future = list.filter(({ text }) =>
    /[а-яё]+(ешь|ишь)(?![а-яё])/i.test(bare(text)),
  ).length;
  const particles = list.filter(({ text }) => PARTICLES.test(bare(text))).length;
  const splitLimit = Math.ceil((list.length * 2) / 10);
  const shortFloor = Math.floor((list.length * 3) / 10);
  const particleFloor = Math.ceil(list.length / 10);
  const broken: string[] = [];
  if (split > splitLimit) broken.push(`14: строение «наблюдение — вывод» ${split}, потолок ${splitLimit}`);
  if (short < shortFloor) broken.push(`15: строк короче пяти слов ${short}, надо ${shortFloor}`);
  if (future > Math.floor(list.length / 2)) broken.push(`18: второе лицо ${future}`);
  if (particles < particleFloor) broken.push(`19: разговорных частиц ${particles}, надо ${particleFloor}`);
  if (!broken.length) continue;
  voice += broken.length;
  console.log(`  ${key} (строк ${list.length}): ${broken.join("; ")}`);
}
console.log(`нарушений: ${voice}`);

const words = thoughts.flatMap(({ kind, klass, question, text }) =>
  [...CATEGORY_WORDS, ...RARE_WORDS]
    .filter((word) => text.toLowerCase().includes(word))
    .map((word) => `${kind} / ${klass} q${question}: «${word}» — ${text}`),
);
console.log(`\nкатегория вместо предмета и редкие слова: ${words.length}`);
for (const line of words) console.log(`  ${line}`);

const opening = (text: string) =>
  (text.toLowerCase().match(/[а-яё]+/)?.[0] ?? "").slice(0, 4);

const columns = new Map<string, Thought[]>();
for (const thought of thoughts) {
  const key = `${thought.kind} q${thought.question}`;
  columns.set(key, [...(columns.get(key) ?? []), thought]);
}

console.log("\nстолбцы, где больше половины классов начинают мысль одним словом:");
let formulas = 0;
for (const [key, column] of columns) {
  if (column.length < 3) continue;
  const counts = new Map<string, number>();
  for (const thought of column) {
    const word = opening(thought.text);
    if (word) counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  for (const [word, count] of counts) {
    if (count * 2 <= column.length) continue;
    formulas += 1;
    console.log(`  ${key}: «${word}…» ${count} из ${column.length}`);
    for (const thought of column) {
      if (opening(thought.text) === word) console.log(`     ${thought.klass}: ${thought.text}`);
    }
  }
}
console.log(`столбцов с формулой: ${formulas}`);

const echoes = thoughts.filter(({ question, text }) => {
  const asked = new Set(
    (QUESTIONS[question] ?? "").split(" ").filter((word) => word.length > 4),
  );
  const opening = significant(text.slice(0, 40));
  return [...asked].filter((word) => opening.has(word)).length >= 2;
});
console.log(
  `\nмыслей, начинающихся словами своего вопроса: ${echoes.length} из ${thoughts.length}`,
);
for (const { kind, klass, question, text } of echoes) {
  console.log(`  ${kind} ${klass} q${question}: ${text}`);
}
