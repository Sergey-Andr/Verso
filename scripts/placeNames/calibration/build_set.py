import csv, io, json, random, sys, time, zipfile, urllib.request, urllib.parse, urllib.error
from collections import defaultdict
from pathlib import Path

G = Path(__file__).parent / "geo"
COUNTRIES = "LT PL DE CZ LV MD RO GE FR IT ES GB TR SK HU BG AT NL US".split()
UK_COUNTRY = {"LT": "Литва", "PL": "Польща", "DE": "Німеччина", "CZ": "Чехія", "LV": "Латвія",
              "MD": "Молдова", "RO": "Румунія", "GE": "Грузія", "FR": "Франція", "IT": "Італія",
              "ES": "Іспанія", "GB": "Велика Британія", "TR": "Туреччина", "SK": "Словаччина",
              "HU": "Угорщина", "BG": "Болгарія", "AT": "Австрія", "NL": "Нідерланди", "US": "США"}
LOCAL_LANG = {"LT": "lt", "PL": "pl", "DE": "de", "CZ": "cs", "LV": "lv", "MD": "ro", "RO": "ro",
              "GE": "ka", "FR": "fr", "IT": "it", "ES": "es", "GB": "en", "TR": "tr", "SK": "sk",
              "HU": "hu", "BG": "bg", "AT": "de", "NL": "nl", "US": "en"}
UA = "verso-name-calibration/0.1 (research script)"

admin1 = {}
for line in (G / "admin1CodesASCII.txt").read_text(encoding="utf8").splitlines():
    code, name, ascii_, _ = line.split("\t")
    admin1[code] = name

cities = {}
world_big = defaultdict(list)
with zipfile.ZipFile(G / "cities1000.zip") as z:
    for line in io.TextIOWrapper(z.open("cities1000.txt"), encoding="utf8"):
        r = line.rstrip("\n").split("\t")
        gid, name, ascii_, alts, lat, lon, fcl, fco, cc = r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8]
        a1, pop = r[10], int(r[14] or 0)
        if pop >= 800_000:
            world_big[ascii_.lower()].append((cc, name, pop))
        if cc in COUNTRIES:
            cities[gid] = dict(id=int(gid), name=name, ascii=ascii_, lat=float(lat), lon=float(lon),
                               fcode=fco, cc=cc, admin1=admin1.get(f"{cc}.{a1}", ""), pop=pop)

names = defaultdict(lambda: defaultdict(list))
for cc in COUNTRIES:
    with zipfile.ZipFile(G / f"alt_{cc}.zip") as z:
        for line in io.TextIOWrapper(z.open(f"{cc}.txt"), encoding="utf8"):
            r = line.rstrip("\n").split("\t")
            gid, lang, val = r[1], r[2], r[3]
            if gid not in cities:
                continue
            hist = len(r) > 7 and r[7] == "1"
            if hist:
                continue
            names[gid][lang].append(val)

pool = defaultdict(list)
traps = []
for gid, c in cities.items():
    n = names[gid]
    if n.get("uk"):
        continue
    if not n.get("wkdt"):
        continue
    c["wkdt"] = n["wkdt"][0]
    c["alts"] = {l: v[:3] for l, v in n.items() if l in ("en", "de", "pl", "ru", "lt", "lv", "fr", "it", "es", LOCAL_LANG[c["cc"]]) }
    pool[c["cc"]].append(c)
    big = [b for b in world_big.get(c["ascii"].lower(), []) if b[0] != c["cc"]]
    if big and c["pop"] < 200_000:
        c["trap_of"] = big[0][1] + " (" + big[0][0] + ")"
        traps.append(c)

rnd = random.Random(30112026)
picked = []
for cc in COUNTRIES:
    items = sorted(pool[cc], key=lambda c: c["pop"])
    rnd.shuffle(items)
    picked += items[:40]
rnd.shuffle(traps)
picked += traps[:80]


def wd_labels(qids):
    cache_file = Path(__file__).parent / "wd_cache.json"
    out = json.loads(cache_file.read_text()) if cache_file.exists() else {}
    todo = [q for q in qids if q not in out]
    for i in range(0, len(todo), 50):
        chunk = todo[i:i + 50]
        url = "https://www.wikidata.org/w/api.php?" + urllib.parse.urlencode(
            dict(action="wbgetentities", ids="|".join(chunk), props="labels", languages="uk|ru", format="json",
                 maxlag="5"))
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        for attempt in range(8):
            try:
                data = json.load(urllib.request.urlopen(req, timeout=60))
                break
            except urllib.error.HTTPError as e:
                if e.code != 429 and e.code < 500:
                    raise
                wait = int(e.headers.get("Retry-After") or 10 * (attempt + 1))
                print("wikidata", e.code, "wait", wait, file=sys.stderr)
                time.sleep(wait)
        for q in chunk:
            e = data.get("entities", {}).get(q, {})
            lab = e.get("labels", {})
            out[q] = {l: lab[l]["value"] for l in ("uk", "ru") if l in lab}
        cache_file.write_text(json.dumps(out, ensure_ascii=False))
        time.sleep(2)
    return out


labels = wd_labels(sorted({c["wkdt"] for c in picked}))
seen = set()
final = []
for c in picked:
    lab = labels.get(c["wkdt"], {})
    if "uk" not in lab or c["id"] in seen:
        continue
    seen.add(c["id"])
    c["truth"] = lab
    c["country_uk"] = UK_COUNTRY[c["cc"]]
    final.append(c)

per = defaultdict(int)
for c in final:
    per[c["cc"]] += 1
out = Path(__file__).parent / "set.json"
out.write_text(json.dumps(final, ensure_ascii=False, indent=1), encoding="utf8")
print(len(final), "places;", sum(1 for c in final if c.get("trap_of")), "traps")
print(dict(per))
