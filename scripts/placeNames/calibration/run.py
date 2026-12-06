import json, os, re, sys, time, urllib.request
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

HERE = Path(__file__).parent
KEY = os.environ["OPENAI_API_KEY"]
MODEL = "gpt-4o-mini"
CHUNK = 25

items = json.loads((HERE / "set.json").read_text(encoding="utf8"))
if not any(c["id"] == 11300817 for c in items):
    items.append(dict(id=11300817, name="Odesa", ascii="Odesa", lat=54.50491, lon=24.82078, fcode="PPL", cc="LT",
                      admin1="Vilnius", pop=0, alts={}, trap_of="Odesa (UA)", truth={"uk": "Одеса", "ru": "Одеса"},
                      country_uk="Литва", country_ru="Литва"))
COUNTRY_RU = {"LT": "Литва", "PL": "Польша", "DE": "Германия", "CZ": "Чехия", "LV": "Латвия", "MD": "Молдова",
              "RO": "Румыния", "GE": "Грузия", "FR": "Франция", "IT": "Италия", "ES": "Испания",
              "GB": "Великобритания", "TR": "Турция", "SK": "Словакия", "HU": "Венгрия", "BG": "Болгария",
              "AT": "Австрия", "NL": "Нидерланды", "US": "США"}
COUNTRY_EN = {"LT": "Lithuania", "PL": "Poland", "DE": "Germany", "CZ": "Czechia", "LV": "Latvia", "MD": "Moldova",
              "RO": "Romania", "GE": "Georgia (country)", "FR": "France", "IT": "Italy", "ES": "Spain",
              "GB": "United Kingdom", "TR": "Turkey", "SK": "Slovakia", "HU": "Hungary", "BG": "Bulgaria",
              "AT": "Austria", "NL": "Netherlands", "US": "United States"}


def call(messages, schema=None, max_tokens=1500):
    body = dict(model=MODEL, temperature=0, max_tokens=max_tokens, messages=messages)
    if schema:
        body["response_format"] = {"type": "json_schema", "json_schema": {"name": "out", "schema": schema, "strict": True}}
    req = urllib.request.Request("https://api.openai.com/v1/chat/completions", data=json.dumps(body).encode(),
                                 headers={"content-type": "application/json", "authorization": f"Bearer {KEY}"})
    for attempt in range(6):
        try:
            data = json.load(urllib.request.urlopen(req, timeout=120))
            return data["choices"][0]["message"]["content"], data.get("usage", {})
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503):
                time.sleep(5 * (attempt + 1))
                continue
            raise
    raise RuntimeError("openai failed")


ITEMS_SCHEMA = {"type": "object", "properties": {"items": {"type": "array", "items": {
    "type": "object", "properties": {"id": {"type": "string"}, "city": {"type": "string"},
                                     "country": {"type": "string"}, "admin": {"type": "string"}},
    "required": ["id", "city", "country", "admin"], "additionalProperties": False}}},
    "required": ["items"], "additionalProperties": False}

POL = {"ru": ("Russian", "Use Russian exonyms where commonly used (Киев, Львов).", "район", "область"),
       "uk": ("Ukrainian", "Use Ukrainian endonyms (Київ, Львів).", "район", "область")}


def variant_a(chunk, loc):
    lang, exo, r, o = POL[loc]
    country = (lambda c: c["country_uk"]) if loc == "uk" else (lambda c: COUNTRY_RU[c["cc"]])
    raws = {str(i): f'{c["name"]}|{country(c)}|{c["admin1"]}' for i, c in enumerate(chunk)}
    prompt = "\n".join([
        f"Translate each item into {lang}.", "Use Cyrillic script only.", exo,
        'Input format: "city|country|admin". Keep order; if part is missing, return empty string.',
        f'Translate administrative terms exactly as: "Raion" -> "{r}", "District" -> "{r}", "Oblast" -> "{o}", "Region" -> "{o}".',
        'Return STRICT JSON: {"items":[{"id":"<id>","city":"","country":"","admin":""}, ...]}. No extra text.',
        "", "Items:", *[f'{n + 1}. id={i} raw="{raw}"' for n, (i, raw) in enumerate(raws.items())]])
    text, usage = call([{"role": "user", "content": prompt}], ITEMS_SCHEMA)
    got = {x["id"]: x["city"] for x in json.loads(text)["items"]}
    return [got.get(str(i), "") for i in range(len(chunk))], usage


SYSTEM_B = {
    "uk": """You write the name of one specific populated place in Ukrainian for a weather website.
Each item is a concrete place identified by its GeoNames id and coordinates. It is often a small village or town that merely shares its name with a famous place elsewhere; it is never that famous place.

How to produce the name:
1. If this exact place (this country, these coordinates) has a name established in Ukrainian usage — capitals, large cities, places with their own Ukrainian Wikipedia article — use that name.
2. Otherwise transcribe the place's own local-language name into Ukrainian Cyrillic the way Ukrainian geographic practice does: by how locals pronounce it, using the conventions for that source language. Do not translate the meaning of the words. Do not borrow the Ukrainian name of a different, better-known place, even when the spelling is identical.
3. English-speaking countries: transcribe by English pronunciation. A town named after a European city is transcribed as the town is pronounced, not given the European city's Ukrainian name, unless the pronunciation matches.
4. Return the bare name: no region, country or clarification in brackets.

Examples (these places are not in the request):
- Moscow, Idaho, United States → Москоу
- Lisbon, Ohio, United States → Лісбон
- Athens, Georgia, United States → Атенс
- Utena, Lithuania → Утена
- Ukmergė, Lithuania → Укмерге
- Gniezno, Poland → Гнезно
- Zugdidi, Georgia → Зугдіді""",
    "ru": """You write the name of one specific populated place in Russian for a weather website.
Each item is a concrete place identified by its GeoNames id and coordinates. It is often a small village or town that merely shares its name with a famous place elsewhere; it is never that famous place.

How to produce the name:
1. If this exact place (this country, these coordinates) has a name established in Russian usage — capitals, large cities, places with their own Russian Wikipedia article — use that name.
2. Otherwise transcribe the place's own local-language name into Russian Cyrillic the way Russian geographic practice does: by how locals pronounce it, using the conventions for that source language. Do not translate the meaning of the words. Do not borrow the Russian name of a different, better-known place, even when the spelling is identical.
3. English-speaking countries: transcribe by English pronunciation. A town named after a European city is transcribed as the town is pronounced, not given the European city's Russian name, unless the pronunciation matches.
4. Return the bare name: no region, country or clarification in brackets.

Examples (these places are not in the request):
- Moscow, Idaho, United States → Москоу
- Lisbon, Ohio, United States → Лисбон
- Athens, Georgia, United States → Атенс
- Utena, Lithuania → Утена
- Ukmergė, Lithuania → Укмерге
- Gniezno, Poland → Гнезно
- Zugdidi, Georgia → Зугдиди""",
}

NAME_SCHEMA = {"type": "object", "properties": {"items": {"type": "array", "items": {
    "type": "object", "properties": {"id": {"type": "string"}, "name": {"type": "string"}},
    "required": ["id", "name"], "additionalProperties": False}}},
    "required": ["items"], "additionalProperties": False}


def describe(i, c):
    d = {"id": str(i), "geonames_id": c["id"], "name": c["name"], "country": COUNTRY_EN[c["cc"]],
         "region": c["admin1"], "lat": round(c["lat"], 4), "lon": round(c["lon"], 4),
         "kind": {"PPLC": "capital", "PPLA": "regional capital", "PPLA2": "district centre"}.get(c["fcode"], "settlement"),
         "population": c["pop"] or None}
    other = {l: v for l, v in (c.get("alts") or {}).items() if l in ("en", "de", "pl", "lt", "lv", "ro", "ka", "hu", "bg", "nl", "tr", "sk", "cs")}
    if other:
        d["other_names"] = other
    return d


DESCRIBE_BASE = None


def variant_b(chunk, loc):
    payload = [describe(i, c) for i, c in enumerate(chunk)]
    text, usage = call([{"role": "system", "content": SYSTEM_B[loc]},
                        {"role": "user", "content": json.dumps({"items": payload}, ensure_ascii=False)}], NAME_SCHEMA)
    got = {x["id"]: x["name"] for x in json.loads(text)["items"]}
    return [got.get(str(i), "") for i in range(len(chunk))], usage


EXAMPLES = json.loads((HERE / "examples.json").read_text(encoding="utf8"))
BIG = json.loads((HERE / "bignames.json").read_text(encoding="utf8"))
LATIN = re.compile(r"[A-Za-zÀ-ɏ]")


def problem(answer, c, loc):
    a = (answer or "").strip()
    if not a:
        return "the answer is empty"
    if LATIN.search(a):
        return f"«{a}» contains Latin letters; write the whole name in Cyrillic"
    other = BIG[loc].get(a.lower())
    if other and other.split(", ")[1] != c["cc"]:
        return (f"«{a}» is the name of {other}, a different place. This place is {c['name']} in "
                f"{c['admin1']}, {COUNTRY_EN[c['cc']]}; write how this place's own name is pronounced locally")
    return None


def variant_c(chunk, loc):
    by_cc = sorted({c["cc"] for c in chunk})
    ex_text = "\n".join(
        f"{COUNTRY_EN[cc]}: " + "; ".join(f"{e['name']} → {e[loc]}" for e in EXAMPLES[cc]) for cc in by_cc)
    payload = [describe(i, c) for i, c in enumerate(chunk)]
    user = ("How other places in the same countries are written (reference for the conventions):\n" + ex_text +
            "\n\nPlaces to name:\n" + json.dumps({"items": payload}, ensure_ascii=False))
    text, usage = call([{"role": "system", "content": SYSTEM_B[loc]}, {"role": "user", "content": user}], NAME_SCHEMA)
    got = {x["id"]: x["name"] for x in json.loads(text)["items"]}
    answers = [got.get(str(i), "") for i in range(len(chunk))]
    for i, c in enumerate(chunk):
        why = problem(answers[i], c, loc)
        if not why:
            continue
        retry_user = user + "\n\nOnly item " + str(i) + " now. Your previous answer was rejected: " + why + "."
        text2, u2 = call([{"role": "system", "content": SYSTEM_B[loc]}, {"role": "user", "content": retry_user}], NAME_SCHEMA)
        for k in ("prompt_tokens", "completion_tokens"):
            usage[k] = usage.get(k, 0) + u2.get(k, 0)
        second = {x["id"]: x["name"] for x in json.loads(text2)["items"]}.get(str(i), "")
        if second and not LATIN.search(second):
            answers[i] = second
    return answers, usage


from sound import similarity2 as similarity
STATS = {"retry": 0, "fallback": 0}
LOG = []
FOREIGN = {"uk": re.compile("[ыэъёЫЭЪЁ]"), "ru": re.compile("[іїєґІЇЄҐ]")}


def check(answer, c, loc, first=True):
    a = (answer or "").strip()
    if not a:
        return "the answer is empty"
    if LATIN.search(a):
        return f"«{a}» contains Latin letters; write the whole name in Cyrillic"
    if FOREIGN[loc].search(a):
        return f"«{a}» uses letters that do not exist in the {'Ukrainian' if loc == 'uk' else 'Russian'} alphabet"
    if similarity(c["name"], a) < 0.5:
        return (f"«{a}» does not sound like «{c['name']}»; it looks like the name of a different place or a translation "
                f"of the words. Transcribe how «{c['name']}» is pronounced locally")
    other = BIG[loc].get(a.lower())
    if first and other and other.split(", ")[1] != c["cc"]:
        return (f"«{a}» is the established name of {other}, a different, better-known place. This place is "
                f"{c['name']} in {c['admin1']}, {COUNTRY_EN[c['cc']]}. If local pronunciation of this place gives "
                f"exactly the same spelling, repeat it; otherwise transcribe how this place is pronounced locally")
    return None


import unicodedata
TWINS = str.maketrans({"a": "а", "e": "е", "i": "і", "o": "о", "c": "с", "p": "р", "x": "х", "y": "у", "k": "к",
                       "A": "А", "E": "Е", "I": "І", "O": "О", "C": "С", "P": "Р", "X": "Х", "K": "К", "M": "М",
                       "H": "Н", "T": "Т", "B": "В"})


def fix_twins(a, loc):
    if not re.search("[А-яІіЇїЄєҐґ]", a or ""):
        return a
    out = []
    for ch in a:
        if LATIN.match(ch):
            base = "".join(x for x in unicodedata.normalize("NFKD", ch) if not unicodedata.combining(x))
            ch = base.translate(TWINS)
            if loc == "ru" and ch == "і":
                ch = "и"
        out.append(ch)
    return "".join(out)


def variant_d_one(c, loc):
    ex_text = f"{COUNTRY_EN[c['cc']]}: " + "; ".join(f"{e['name']} → {e[loc]}" for e in EXAMPLES[c["cc"]])
    user = ("How other places in the same country are written (reference for the conventions only, "
            "these are different places):\n" + ex_text + "\n\nPlace to name:\n" +
            json.dumps({"items": [describe(0, c)]}, ensure_ascii=False))
    msgs = [{"role": "system", "content": SYSTEM_B[loc]}, {"role": "user", "content": user}]
    text, usage = call(msgs, NAME_SCHEMA, max_tokens=200)
    a = (json.loads(text)["items"] or [{"name": ""}])[0]["name"]
    why = check(a, c, loc)
    if why:
        STATS["retry"] += 1
        msgs += [{"role": "assistant", "content": text},
                 {"role": "user", "content": "Rejected: " + why + ". Answer again in the same JSON format."}]
        text2, u2 = call(msgs, NAME_SCHEMA, max_tokens=200)
        for k in ("prompt_tokens", "completion_tokens"):
            usage[k] = usage.get(k, 0) + u2.get(k, 0)
        a2 = fix_twins((json.loads(text2)["items"] or [{"name": ""}])[0]["name"], loc)
        why2 = check(a2, c, loc, first=False)
        only_famous = check(a, c, loc, first=False) is None
        LOG.append(dict(name=c["name"], cc=c["cc"], first=a, why=why, second=a2, why2=why2))
        if only_famous and not why2 and similarity(c["name"], a2) < similarity(c["name"], a) - 0.1:
            STATS["fallback"] += 1
            a = c["name"]
        elif only_famous and (why2 or lev(a.lower(), a2.lower()) <= 1):
            STATS["kept_first"] = STATS.get("kept_first", 0) + 1
        elif why2:
            STATS["fallback"] += 1
            a = c["name"]
        else:
            a = a2
    return a, usage


def describe_product(i, c, loc):
    d = DESCRIBE_BASE(i, c)
    d.pop("other_names", None)
    d["country"] = c["country_uk"] if loc == "uk" else COUNTRY_RU[c["cc"]]
    return d


def variant_p(chunk, loc):
    global describe
    original = describe
    describe = lambda i, c: describe_product(i, c, loc) if c is not None else None
    try:
        return variant_d(chunk, loc)
    finally:
        describe = original


def variant_d(chunk, loc):
    res = [variant_d_one(c, loc) for c in chunk]
    usage = {"prompt_tokens": sum(u.get("prompt_tokens", 0) for _, u in res),
             "completion_tokens": sum(u.get("completion_tokens", 0) for _, u in res)}
    return [a for a, _ in res], usage


def norm(s):
    s = (s or "").strip().lower()
    s = re.sub(r"\s*\(.*?\)", "", s).split(",")[0]
    s = s.replace("ʼ", "'").replace("’", "'").replace("`", "'").replace("ё", "е").replace("́", "")
    return s.strip()


def lev(a, b):
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def score_for(seq, answers, loc):
    rows = []
    for c, a in zip(seq, answers):
        t = c["truth"].get(loc)
        if not t:
            continue
        na, nt = norm(a), norm(t)
        d = lev(na, nt)
        rows.append(dict(id=c["id"], name=c["name"], cc=c["cc"], trap=bool(c.get("trap_of")), truth=t, got=a,
                         exact=na == nt, near=d <= 1, far=d > max(2, len(nt) // 2)))
    return rows


def run(variant, loc):
    fn = {"A": variant_a, "B": variant_b, "C": variant_c, "D": variant_d, "P": variant_p}[variant]
    order = sorted(items, key=lambda c: c["cc"]) if variant == "C" else items
    chunks = [order[i:i + CHUNK] for i in range(0, len(order), CHUNK)]
    with ThreadPoolExecutor(8) as ex:
        res = list(ex.map(lambda ch: fn(ch, loc), chunks))
    answers = [a for r in res for a in r[0]]
    tokens = sum(r[1].get("prompt_tokens", 0) + r[1].get("completion_tokens", 0) for r in res)
    rows = score_for(order, answers, loc)
    (HERE / f"out_{variant}_{loc}.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf8")
    n = len(rows)
    tr = [r for r in rows if r["trap"]]
    (HERE / f"log_{variant}_{loc}.json").write_text(json.dumps(LOG, ensure_ascii=False, indent=1), encoding="utf8")
    print(f"{variant} {loc}: n={n} exact={sum(r['exact'] for r in rows)} near={sum(r['near'] for r in rows)} "
          f"far={sum(r['far'] for r in rows)} | traps n={len(tr)} exact={sum(r['exact'] for r in tr)} "
          f"far={sum(r['far'] for r in tr)} | tokens={tokens} {STATS}")


DESCRIBE_BASE = describe

if __name__ == "__main__":
    for spec in sys.argv[1:]:
        v, loc = spec.split(":")
        run(v, loc)
