const CYR: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", ґ: "g", д: "d", е: "e", є: "e", ё: "e", ж: "z", з: "z", и: "i",
  і: "i", ї: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t",
  у: "u", ф: "f", х: "h", ц: "c", ч: "c", ш: "s", щ: "s", ь: "", ъ: "", ы: "i", э: "e", ю: "u",
  я: "a", "'": "", "’": "", "ʼ": "",
};

const LATIN_FOLD: [string, string][] = [
  ["ł", "l"],
  ["ß", "s"],
  ["đ", "d"],
  ["ı", "i"],
  ["ø", "o"],
  ["æ", "e"],
];

const CLASS: [string, string][] = [
  ["ph", "f"], ["th", "t"], ["sh", "s"], ["ch", "c"], ["cz", "c"], ["sz", "s"], ["zs", "z"],
  ["gy", "d"], ["dz", "c"], ["ts", "c"], ["tz", "c"], ["ck", "k"], ["x", "ks"], ["w", "v"],
  ["q", "k"], ["c", "k"], ["j", "i"], ["y", "i"], ["h", "g"], ["z", "s"],
];

const replaceAll = (s: string, pairs: [string, string][]) =>
  pairs.reduce((acc, [from, to]) => acc.split(from).join(to), s);

export const latinFold = (s: string): string =>
  replaceAll(s.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, ""), LATIN_FOLD);

export const cyrillicFold = (s: string): string =>
  [...s.toLowerCase()].map((ch) => CYR[ch] ?? ch).join("");

export const lev = (a: string, b: string): number => {
  const x = [...a];
  const y = [...b];
  let prev = Array.from({ length: y.length + 1 }, (_, i) => i);
  for (let i = 1; i <= x.length; i += 1) {
    const cur = [i];
    for (let j = 1; j <= y.length; j += 1)
      cur.push(Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)));
    prev = cur;
  }
  return prev[y.length];
};

const skeleton = (s: string): string => {
  let out = replaceAll(s.replace(/[^a-z]/g, ""), CLASS);
  out = replaceAll(out, [["g", "k"], ["d", "t"], ["b", "p"], ["v", "f"], ["c", "s"]]);
  out = out.replace(/[aeiou]+/g, "");
  return out.replace(/(.)\1+/g, "$1");
};

const coarse = (s: string): string => {
  let out = s.replace(/[^a-z]/g, "");
  out = out.replace(/aw|ow/g, "o");
  out = out.replace(/^w|(?<=[aeiou])w/g, "u");
  out = replaceAll(out, CLASS);
  out = out.replace(/[eiy]+/g, "i");
  out = out.replace(/[ou]+/g, "o");
  return out.replace(/(.)\1+/g, "$1");
};

const ratio = (a: string, b: string, emptyBoth: number) => {
  if (!a && !b) return emptyBoth;
  return 1 - lev(a, b) / Math.max(a.length, b.length, 1);
};

const consonantSimilarity = (source: string, answer: string): number =>
  ratio(skeleton(latinFold(source).replace(/aw|ow/g, "o")), skeleton(cyrillicFold(answer)), 1);

export const soundSimilarity = (source: string, answer: string): number => {
  const full = ratio(coarse(latinFold(source)), coarse(cyrillicFold(answer)), 1);
  return (full + consonantSimilarity(source, answer)) / 2;
};
