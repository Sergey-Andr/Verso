import io, json, zipfile
from pathlib import Path
G = Path(__file__).parent / "geo"
CC = "LT PL DE CZ LV MD RO GE FR IT ES GB TR SK HU BG AT NL US UA BE RU PT GR".split()
big = {}
with zipfile.ZipFile(G / "cities1000.zip") as z:
    for line in io.TextIOWrapper(z.open("cities1000.txt"), encoding="utf8"):
        r = line.rstrip("\n").split("\t")
        if r[8] in CC and int(r[14] or 0) >= 300000:
            big[r[0]] = (r[1], r[8])
out = {"uk": {}, "ru": {}}
for cc in CC:
    with zipfile.ZipFile(G / f"alt_{cc}.zip") as z:
        for line in io.TextIOWrapper(z.open(f"{cc}.txt"), encoding="utf8"):
            r = line.rstrip("\n").split("\t")
            if r[1] in big and r[2] in out:
                out[r[2]][r[3].lower()] = f"{big[r[1]][0]}, {big[r[1]][1]}"
Path(__file__).with_name("bignames.json").write_text(json.dumps(out, ensure_ascii=False))
print(len(out["uk"]), len(out["ru"]), out["uk"].get("варшава"), out["uk"].get("одеса"), out["uk"].get("відень"))
