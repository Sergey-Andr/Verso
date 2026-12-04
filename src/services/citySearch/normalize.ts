const LATIN_LETTERS: Record<string, string> = {
  ł: "l",
  ø: "o",
  ß: "ss",
  đ: "d",
  æ: "ae",
  œ: "oe",
  ı: "i",
  þ: "th",
};

const COMBINING_MARK = /\p{M}/u;
const LATIN_BEFORE = /[a-z]$/;

export const normalizeName = (value: string): string => {
  const lower = value.toLowerCase().replace(/ё/g, "е");
  let out = "";
  for (const ch of lower.normalize("NFD")) {
    if (COMBINING_MARK.test(ch)) {
      if (!LATIN_BEFORE.test(out)) out += ch;
      continue;
    }
    out += LATIN_LETTERS[ch] ?? ch;
  }
  return out
    .normalize("NFC")
    .replace(/['’ʼ`ʹ]/g, "")
    .replace(/[-‐–—.,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

export const allowedTypos = (length: number): number =>
  length >= 7 ? 2 : length >= 4 ? 1 : 0;

export type NameDistance = { whole: number | null; prefix: number | null };

const WIDTH = 128;
const INF = 1 << 20;
const rows = [new Int32Array(WIDTH), new Int32Array(WIDTH), new Int32Array(WIDTH)];

export const nameDistance = (
  query: string,
  name: string,
  limit: number,
): NameDistance | null => {
  const n = query.length;
  const m = Math.min(name.length, n + limit + 1, WIDTH - 1);
  if (name.length < n - limit || n >= WIDTH) return null;

  let prevPrev = rows[0];
  let prev = rows[1];
  let row = rows[2];
  for (let j = 0; j <= m; j += 1) prev[j] = j <= limit ? j : INF;

  for (let i = 1; i <= n; i += 1) {
    const from = Math.max(1, i - limit);
    const to = Math.min(m, i + limit);
    row[0] = i <= limit ? i : INF;
    if (from > 1) row[from - 1] = INF;
    let rowMin = row[0];
    for (let j = from; j <= to; j += 1) {
      const cost = query.charCodeAt(i - 1) === name.charCodeAt(j - 1) ? 0 : 1;
      let value = prev[j - 1] + cost;
      if (j < i + limit && prev[j] + 1 < value) value = prev[j] + 1;
      if (j > from && row[j - 1] + 1 < value) value = row[j - 1] + 1;
      if (
        i > 1 &&
        j > 1 &&
        query.charCodeAt(i - 1) === name.charCodeAt(j - 2) &&
        query.charCodeAt(i - 2) === name.charCodeAt(j - 1) &&
        prevPrev[j - 2] + 1 < value
      )
        value = prevPrev[j - 2] + 1;
      row[j] = value;
      if (value < rowMin) rowMin = value;
    }
    if (to < m) row[to + 1] = INF;
    if (rowMin > limit) return null;
    const spare = prevPrev;
    prevPrev = prev;
    prev = row;
    row = spare;
  }

  const fullLength = name.length;
  const whole =
    fullLength <= m && Math.abs(fullLength - n) <= limit && prev[fullLength] <= limit
      ? prev[fullLength]
      : null;
  let best = INF;
  const last = Math.min(fullLength - 1, n + limit, m);
  for (let j = Math.max(1, n - limit); j <= last; j += 1)
    if (prev[j] < best) best = prev[j];
  const prefix = best <= limit ? best : null;
  return whole === null && prefix === null ? null : { whole, prefix };
};
