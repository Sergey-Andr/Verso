import json, re, sys
from concurrent.futures import ThreadPoolExecutor
from run import call, lev, FOREIGN, LATIN
import q

RULE_OLD = {
 "uk": " Lines of type region are first-level regions of that country: give the name Ukrainian sources use, with the generic word in Ukrainian (Kaunas County, LT → Каунаський повіт; Masovian, PL → Мазовецьке воєводство; Texas, US → Техас).",
 "ru": " Lines of type region are first-level regions of that country: give the name Russian sources use, with the generic word in Russian (Kaunas County, LT → Каунасский уезд; Masovian, PL → Мазовецкое воеводство; Texas, US → Техас).",
}
RULE = {
 "uk": " Lines of type region are first-level regions, never cities, even when the name equals a city. Answer each region in exactly the same form as the region examples of its country, with the same generic word (повіт, воєводство, край, район…), in Ukrainian; with no examples, use the form Ukrainian sources use (Texas, US → Техас).",
 "ru": " Lines of type region are first-level regions, never cities, even when the name equals a city. Answer each region in exactly the same form as the region examples of its country, with the same generic word (уезд, воеводство, край, район…), in Russian; with no examples, use the form Russian sources use (Texas, US → Техас).",
}
regions = json.load(open("regions.json"))
import io, zipfile, os, urllib.request
C = os.path.join(os.environ["CLAUDE_JOB_DIR"], "tmp", "geonames-cache")
ALL = {}
txt = urllib.request.urlopen("https://download.geonames.org/export/dump/admin1CodesASCII.txt").read().decode()
adm = {l.split("\t")[3]: (l.split("\t")[1], l.split("\t")[0].split(".")[0]) for l in txt.splitlines()}
for cc in {r["cc"] for r in regions}:
    zz = zipfile.ZipFile(f"{C}/alternatenames_{cc}.zip")
    for l in io.TextIOWrapper(zz.open(f"{cc}.txt"), encoding="utf8"):
        r = l.rstrip("\n").split("\t")
        if r[1] in adm and r[2] in ("uk", "ru") and not (len(r) > 7 and r[7] == "1"):
            d = ALL.setdefault(r[1], {"name": adm[r[1]][0], "cc": adm[r[1]][1]})
            if r[2] not in d or (len(r) > 4 and r[4] == "1"): d[r[2]] = r[3]
N_EX = int(os.environ.get("REGION_EX", "0"))

def examples(chunk, loc):
    if not N_EX: return ""
    ids = {str(r["id"]) for r in chunk}
    out = []
    for cc in sorted({r["cc"] for r in chunk}):
        ex = [(d["name"], d[loc]) for g, d in sorted(ALL.items()) if d["cc"] == cc and g not in ids and loc in d][:N_EX]
        if ex: out.append(f"{cc} regions: " + "; ".join(f"{a} → {b}" for a, b in ex))
    return "Conventions (other regions):\n" + "\n".join(out) + "\n" if out else ""

def norm(s): return re.sub(r"\s+", " ", (s or "").strip().lower().replace("ё", "е").replace("’", "'").replace("ʼ", "'"))

REGION_SYSTEM = {
 "uk": "Translate first-level administrative regions into Ukrainian for a weather site. Line: id|region name|country. These are regions, never cities, even when the name equals a city's name. Give the region's name as Ukrainian sources write it, with the generic word of that country's regions (повіт, воєводство, край, район, область, штат…), in the same form as the country's examples. Examples: Kaunas, LT → Каунаський повіт; Masovian, PL → Мазовецьке воєводство; Bavaria, DE → Баварія; Texas, US → Техас. Reply one line per item: id=name.",
 "ru": "Translate first-level administrative regions into Russian for a weather site. Line: id|region name|country. These are regions, never cities, even when the name equals a city's name. Give the region's name as Russian sources write it, with the generic word of that country's regions (уезд, воеводство, край, район, область, штат…), in the same form as the country's examples. Examples: Kaunas, LT → Каунасский уезд; Masovian, PL → Мазовецкое воеводство; Bavaria, DE → Бавария; Texas, US → Техас. Reply one line per item: id=name.",
}
SEPARATE = os.environ.get("REGION_SEPARATE") == "1"

def run_batch(chunk, loc):
    if SEPARATE:
        user = examples(chunk, loc) + "Regions:\n" + "\n".join(f"{i}|{r['name']}|{r['cc']}" for i, r in enumerate(chunk))
        system = REGION_SYSTEM[loc].replace(" Reply one line per item: id=name.", " Reply as JSON items with id and name.")
        text, u = call([{"role": "system", "content": system}, {"role": "user", "content": user}], q.run.NAME_SCHEMA, max_tokens=800)
        got = {x["id"]: x["name"].strip() for x in json.loads(text)["items"]}
        return [got.get(str(i), "") for i in range(len(chunk))], u
    system = q.COMPACT2[loc].replace(" Reply one line", RULE[loc] + " Reply one line")
    user = examples(chunk, loc) + "Places:\n" + "\n".join(f"{i}|{r['name']}|{r['cc']}||region|" for i, r in enumerate(chunk))
    text, u = call([{"role": "system", "content": system}, {"role": "user", "content": user}], None, max_tokens=600)
    got = q.parse(text)
    return [got.get(str(i), "") for i in range(len(chunk))], u

for loc in sys.argv[1:]:
    rs = [r for r in regions if loc in r["truth"]]
    chunks = [rs[i:i + 10] for i in range(0, len(rs), 10)]
    with ThreadPoolExecutor(8) as ex: res = list(ex.map(lambda c: run_batch(c, loc), chunks))
    ans = [a for r in res for a in r[0]]
    tok = sum(r[1]["prompt_tokens"] + r[1]["completion_tokens"] for r in res)
    exact = near = latin = 0; bad = []
    for r, a in zip(rs, ans):
        d = lev(norm(a), norm(r["truth"][loc]))
        exact += d == 0; near += d <= 2; latin += bool(LATIN.search(a) or FOREIGN[loc].search(a))
        if d > 2: bad.append((r["name"], r["cc"], r["truth"][loc], a))
    print(loc, dict(n=len(rs), tok_per_region=round(tok / len(rs), 1), exact=exact, near2=near, bad_alphabet=latin))
    print("  misses:", bad[:25])
