import { existsSync, readFileSync } from "node:fs";

export const PLACES = new Set(["temp", "feels", "wind", "gusts", "humidity", "now", "morning", "night", "yesterday", "evening"]);
const NUM = /[+\-−]?\d+(?:[.,]\d+)?/g;
const WORDS = new Set(
  (
    "плюс минус мінус ноль нуль нуля нулю нулі один одна одного одному единица два две дві двох двух три трёх трех трьох четыре чотири четырёх чотирьох " +
    "пять пяти п'ять п'яти шесть шести шість семь семи сім восемь восьми вісім девять девяти дев'ять дев'яти десять десяти " +
    "двадцать двадцяти двадцять тридцать тридцять сорок пятьдесят п'ятдесят шестьдесят шістдесят семьдесят сімдесят восемьдесят вісімдесят " +
    "девяносто дев'яносто сто сотня сотню сотні " +
    "одиннадцать одиннадцати одинадцять одинадцяти двенадцать двенадцати дванадцять дванадцяти тринадцать тринадцати тринадцять тринадцяти " +
    "четырнадцать четырнадцати чотирнадцять чотирнадцяти пятнадцать пятнадцати п'ятнадцять п'ятнадцяти шестнадцать шестнадцати шістнадцять шістнадцяти " +
    "семнадцать семнадцати сімнадцять сімнадцяти восемнадцать восемнадцати вісімнадцять вісімнадцяти девятнадцать девятнадцати дев'ятнадцять дев'ятнадцяти " +
    "двадцати тридцати тридцяти сорока п'ятдесяти пятидесяти шестидесяти шістдесяти семидесяти сімдесяти восьмидесяти вісімдесяти девяноста дев'яноста " +
    "четырёх четырех чотирьох шести шести семи восьми восьми дев'яти десяти одного однієї двох трьох"
  ).split(" "),
);
const isNumberWord = (t) => WORDS.has(t.key.replace(/[’ʼ]/g, "'"));

export const tokens = (text) =>
  text
    .split(/\s+/)
    .filter(Boolean)
    .map((raw) => ({
      raw,
      key: raw
        .replace(/\{\{(\w+)\}\}/g, "#")
        .replace(NUM, "#")
        .toLowerCase()
        .replace(/[^\p{L}\p{N}#'’ʼ-]/gu, "")
        .replace(/^-+|-+$/g, ""),
    }));

export function match(variant, answer, numbers) {
  const v = tokens(variant).filter((t) => t.key);
  const a = tokens(answer);
  const kept = new Set();
  let j = 0;
  let filled = variant;
  for (const t of v) {
    const places = t.raw.match(/\{\{\w+\}\}/g) ?? [];
    if (places.length) {
      const bare = !t.key.replace("#", "");
      while (j < a.length && !(a[j].key && (a[j].key === t.key || (bare && isNumberWord(a[j]))))) j++;
      if (j === a.length) return { ok: false, missing: t.raw };
      kept.add(j);
      if (a[j].key !== t.key) while (j + 1 < a.length && isNumberWord(a[j + 1])) kept.add(++j);
      for (const place of places) filled = filled.replace(place, numbers[place.slice(2, -2)] ?? a[j].raw.match(NUM)?.[0] ?? "");
      j++;
      continue;
    }
    while (j < a.length && a[j].key !== t.key) j++;
    if (j === a.length) return { ok: false, missing: t.raw };
    kept.add(j++);
  }
  return { ok: true, filled, answer: a.map((t, i) => ({ text: t.raw, kept: kept.has(i) })) };
}

export const numbersOf = (file) => {
  const text = existsSync(file) ? readFileSync(file, "utf8") : "";
  const n = (re) => text.match(re)?.[1];
  return {
    temp: n(/(?:Днём|Днем|днём|Удень|Вдень|удень|вдень|сегодня|сьогодні|потеплеет до|потеплішає до)\s+(?:до\s+)?([+\-−]?\d+)/),
    feels: n(/(?:ощущается как|відчувається як)\s+([+\-−]?\d+)/),
    humidity: n(/(?:Влажность|Вологість)\s+(\d+)/),
    wind: n(/(?:ветер|вітер)\s+(\d+)/),
    gusts: n(/(?:порывы до|пориви до)\s+(\d+)/),
    now: n(/(?:Сейчас|Зараз)\s+([+\-−]?\d+)/),
    morning: n(/(?:Утром|Зранку)\s+([+\-−]?\d+)/),
    night: n(/(?:окрепнет до|посилиться до)\s+([+\-−]?\d+)/),
    yesterday: n(/(?:днём было|вдень було|удень було)\s+([+\-−]?\d+)/),
    evening: n(/(?:похолодает до|похолоднішає до)\s+([+\-−]?\d+)/),
  };
};

export function readSelected(file) {
  const thoughts = [];
  const unreadable = [];
  for (const line of readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue;
    const head = line.match(/^(\d+)\.\s+(.+)$/);
    if (head) {
      thoughts.push({ n: Number(head[1]), label: head[2].trim(), variants: [] });
      continue;
    }
    const v = line.match(/^-\s+(d\d+)\/(q(\d+)-s\d+)\s+\|\s+(.+?)\s+\|\s+(.+)$/);
    if (!v || !thoughts.length) {
      unreadable.push(line);
      continue;
    }
    thoughts.at(-1).variants.push({ day: v[1], file: v[2], q: Number(v[3]), question: v[4], text: v[5].trim() });
  }
  return { thoughts, unreadable };
}
