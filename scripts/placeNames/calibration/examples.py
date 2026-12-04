import io, json, random, zipfile
from collections import defaultdict
from pathlib import Path
G = Path(__file__).parent / "geo"
COUNTRIES = "LT PL DE CZ LV MD RO GE FR IT ES GB TR SK HU BG AT NL US".split()
cities = {}
big_uk = {}
with zipfile.ZipFile(G / "cities1000.zip") as z:
    for line in io.TextIOWrapper(z.open("cities1000.txt"), encoding="utf8"):
        r = line.rstrip("\n").split("\t")
        if r[8] in COUNTRIES:
            cities[r[0]] = (r[1], r[8], int(r[14] or 0))
names = defaultdict(dict)
for cc in COUNTRIES:
    with zipfile.ZipFile(G / f"alt_{cc}.zip") as z:
        for line in io.TextIOWrapper(z.open(f"{cc}.txt"), encoding="utf8"):
            r = line.rstrip("\n").split("\t")
            if r[1] in cities and r[2] in ("uk", "ru") and not (len(r) > 7 and r[7] == "1"):
                pref = len(r) > 4 and r[4] == "1"
                if r[2] not in names[r[1]] or pref:
                    names[r[1]][r[2]] = r[3]
rnd = random.Random(7)
ex = {}
for cc in COUNTRIES:
    rows = [(cities[g][0], n, cities[g][2]) for g, n in names.items() if cities[g][1] == cc and "uk" in n and "ru" in n]
    small = [r for r in rows if r[2] < 50000]
    rnd.shuffle(small)
    rows.sort(key=lambda r: -r[2])
    pick = rows[:3] + small[:22]
    ex[cc] = [{"name": a, "uk": n["uk"], "ru": n["ru"]} for a, n, _ in pick]
Path(__file__).with_name("examples.json").write_text(json.dumps(ex, ensure_ascii=False, indent=0), encoding="utf8")
for cc in ("LT", "RO", "US"):
    print(cc, len(ex[cc]), [(e["name"], e["uk"]) for e in ex[cc][:12]])
