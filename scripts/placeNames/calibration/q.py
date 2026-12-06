import json, re, sys, time, statistics
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import run
from run import call, check as base_check, fix_twins, lev, score_for, items, COUNTRY_RU
from sound import similarity2 as similarity

REF = json.loads((Path(__file__).parent / "../../../src/app/api/translate/place/reference.json").read_text(encoding="utf8"))
run.BIG = {loc: {k: v.replace("|", ", ") for k, v in REF["famous"][loc].items()} for loc in ("uk", "ru")}

COMPACT = {
 "uk": "Name each place in Ukrainian for a weather site. Line: id|name|country|region|type|population. Each is one specific place, often small, sharing a name with a famous place it is NOT. If this exact place has an established Ukrainian name, use it; otherwise transcribe its local name by local pronunciation using Ukrainian conventions for that language (never translate word meanings; English-speaking places by English pronunciation: Warsaw, Indiana → Ворсо). Reply one line per item: id=name. Bare name only.",
 "ru": "Name each place in Russian for a weather site. Line: id|name|country|region|type|population. Each is one specific place, often small, sharing a name with a famous place it is NOT. If this exact place has an established Russian name, use it; otherwise transcribe its local name by local pronunciation using Russian conventions for that language (never translate word meanings; English-speaking places by English pronunciation: Warsaw, Indiana → Уорсо). Reply one line per item: id=name. Bare name only.",
}
COMPACT2 = {
 "uk": "Name each place in Ukrainian for a weather site. Line: id|name|country|region|type|population. Each is one specific place, often small, sharing a name with a famous place it is NOT. Use an established Ukrainian name only if this exact place has one; otherwise transcribe its local name by local pronunciation with Ukrainian conventions for that language. Never translate word meanings. Examples: Moscow, US-Idaho → Москоу; Lisbon, US-Ohio → Лісбон; East Chicago, US → Іст-Чикаго; Lake Catherine, US → Лейк-Катерин; Kėdainiai, LT → Кедайняй; Gătaia, RO → Гетая. Reply one line per item: id=name. Bare name only.",
 "ru": "Name each place in Russian for a weather site. Line: id|name|country|region|type|population. Each is one specific place, often small, sharing a name with a famous place it is NOT. Use an established Russian name only if this exact place has one; otherwise transcribe its local name by local pronunciation with Russian conventions for that language. Never translate word meanings. Examples: Moscow, US-Idaho → Москоу; Lisbon, US-Ohio → Лисбон; East Chicago, US → Ист-Чикаго; Lake Catherine, US → Лейк-Кэтрин; Kėdainiai, LT → Кедайняй; Gătaia, RO → Гэтая. Reply one line per item: id=name. Bare name only.",
}
SYSTEM = dict(COMPACT)

FAMOUS_RETRY = {
 "uk": "Each line is a place that shares its name with a famous city elsewhere but is a different place. First write how its own locals pronounce the name (simple English respelling), then the Ukrainian transcription of that pronunciation. Line: id|name|country|region. Reply: id=respelling=name. Examples: Moscow, US-Idaho = MOSS-koh = Москоу; Athens, US-Georgia = ATH-inz = Атенс; Lisbon, US-Ohio = LIZ-bin = Лісбон; Kingston, JM = KING-stun = Кінгстон.",
 "ru": "Each line is a place that shares its name with a famous city elsewhere but is a different place. First write how its own locals pronounce the name (simple English respelling), then the Russian transcription of that pronunciation. Line: id|name|country|region. Reply: id=respelling=name. Examples: Moscow, US-Idaho = MOSS-koh = Москоу; Athens, US-Georgia = ATH-inz = Атенс; Lisbon, US-Ohio = LIZ-bin = Лисбон; Kingston, JM = KING-stun = Кингстон.",
}
SPLIT_RETRY = [False]

KIND = {"PPLC": "capital", "PPLA": "region capital", "PPLA2": "district centre"}
COL = {"uk": 1, "ru": 2}

def words(s): return len(s.split())
def check(a, c, loc, first=True):
    a2 = (a or "").strip()
    if a2 and (re.search(r"[()]", a2) or words(a2) > words(c["name"])):
        return f"«{a2}» adds words not in the name"
    return base_check(a, c, loc, first)

def famous_of(a, c, loc):
    other = run.BIG[loc].get((a or "").lower())
    return bool(other and other.split(", ")[1] != c["cc"])

LAT = re.compile(r"[A-Za-z\u00C0-\u024F]")

def substitutions(rows, loc):
    by = {c["id"]: c for c in items}
    subs = lat = 0
    for r in rows:
        c, g = by[r["id"]], r["got"]
        if LAT.search(g): lat += 1
        elif famous_of(g, c, loc) and not r["near"]: subs += 1
        elif similarity(c["name"], g) < 0.5 and not r["near"]: subs += 1
    return subs, lat

import io, zipfile, os
def latin_famous():
    out = {}
    z = zipfile.ZipFile(os.path.join(os.environ["CLAUDE_JOB_DIR"], "tmp", "geonames-cache", "cities1000.zip"))
    for l in io.TextIOWrapper(z.open("cities1000.txt"), encoding="utf8"):
        r = l.rstrip("\n").split("\t")
        if int(r[14] or 0) >= 300000:
            for n in (r[1], r[2]): out.setdefault(n.lower(), set()).add(r[8])
    return out
LATIN_FAMOUS = latin_famous()

def namesake(c):
    ccs = LATIN_FAMOUS.get(c["name"].lower(), set())
    return bool(ccs - {c["cc"]})

NAMESAKE = {
 "uk": "Name one place in Ukrainian for a weather site. It shares its name with a famous city in another country but is a different, usually small place. Transcribe how its own locals pronounce the name, with Ukrainian conventions; English-speaking places by English pronunciation. Use the famous city's Ukrainian name only if locals pronounce this place's name the same way. Examples: Moscow, Idaho, US → Москоу; Athens, Georgia, US → Атенс; Lisbon, Ohio, US → Лісбон. Reply with the bare name only.",
 "ru": "Name one place in Russian for a weather site. It shares its name with a famous city in another country but is a different, usually small place. Transcribe how its own locals pronounce the name, with Russian conventions; English-speaking places by English pronunciation. Use the famous city's Russian name only if locals pronounce this place's name the same way. Examples: Moscow, Idaho, US → Москоу; Athens, Georgia, US → Атенс; Lisbon, Ohio, US → Лисбон. Reply with the bare name only.",
}
NS_MODE = ["p"]

def namesake_one(c, loc):
    msgs = [{"role": "system", "content": NAMESAKE[loc]}, {"role": "user", "content": f"{c['name']}|{c['cc']}|{c['admin1']}|{KIND.get(c['fcode'], 'place')}|{c['pop'] or ''}"}]
    a, usage = call(msgs, None, max_tokens=30)
    a = a.strip()
    why = check(a, c, loc)
    if not why: return a, usage
    msgs += [{"role": "assistant", "content": a}, {"role": "user", "content": f"Rejected: {why}. Answer again with the bare name."}]
    a2, u2 = call(msgs, None, max_tokens=30)
    for k in ("prompt_tokens", "completion_tokens"): usage[k] = usage.get(k, 0) + u2.get(k, 0)
    a2 = fix_twins(a2.strip(), loc)
    why2 = check(a2, c, loc, False)
    only_famous = check(a, c, loc, False) is None
    if only_famous and not why2 and similarity(c["name"], a2) < similarity(c["name"], a) - 0.1: return c["name"], usage
    if only_famous and (why2 or lev(a.lower(), a2.lower()) <= 1): return a, usage
    if why2: return c["name"], usage
    return a2, usage

def hybrid(chunk, loc):
    single = [c for c in chunk if namesake(c)]
    rest = [c for c in chunk if not namesake(c)]
    res = {}
    usage = {"prompt_tokens": 0, "completion_tokens": 0}
    def one(c):
        if NS_MODE[0] == "short":
            a, u = namesake_one(c, loc)
            return c["id"], a, u
        a, u = run.variant_p([c], loc)
        return c["id"], a[0], u
    def many(cs):
        if not cs: return [], {}
        a, u = batch(cs, loc, 0)
        return list(zip([c["id"] for c in cs], a)), u
    with ThreadPoolExecutor(1 + len(single)) as ex:
        fb = ex.submit(many, rest)
        fs = [ex.submit(one, c) for c in single]
        pairs, u = fb.result()
        for k in usage: usage[k] += u.get(k, 0)
        res.update(dict(pairs))
        for f in fs:
            cid, a, u = f.result()
            for k in usage: usage[k] += u.get(k, 0)
            res[cid] = a
    return [res[c["id"]] for c in chunk], usage

def line(i, c):
    pop = c["pop"] or ""
    return f"{i}|{c['name']}|{c['cc']}|{c['admin1']}|{KIND.get(c['fcode'], 'place')}|{pop}"

def conventions(chunk, loc, n):
    if not n: return ""
    out = []
    for cc in sorted({c["cc"] for c in chunk}):
        ex = REF["examples"].get(cc, [])[:n]
        if ex: out.append(f"{cc}: " + "; ".join(f"{e[0]}={e[COL[loc]]}" for e in ex))
    return ("Conventions (other places):\n" + "\n".join(out) + "\n") if out else ""

def parse(text):
    got = {}
    for l in (text or "").splitlines():
        m = re.match(r"\s*(\d+)\s*(?:=|:|→|->|\.|\))\s*(.+?)\s*$", l)
        if m: got[m.group(1)] = m.group(2).strip()
    return got

def ask(system, user):
    body_msgs = [{"role": "system", "content": system}, {"role": "user", "content": user}]
    text, usage = call(body_msgs, None, max_tokens=40 * 30)
    return text, usage

def batch(chunk, loc, n):
    conv = conventions(chunk, loc, n)
    text, usage = ask(SYSTEM[loc], conv + "Places:\n" + "\n".join(line(i, c) for i, c in enumerate(chunk)))
    got = parse(text)
    first = [got.get(str(i), "") for i in range(len(chunk))]
    why = [check(a, c, loc) for a, c in zip(first, chunk)]
    bad = [i for i, w in enumerate(why) if w]
    final = list(first)
    if bad:
        def note(i):
            if check(first[i], chunk[i], loc, False) is None:
                return f"your answer «{first[i]}» is a different, famous place; write how THIS place's name is pronounced by its locals, from scratch"
            return f"your answer «{first[i]}» was rejected: {why[i]}"
        got2 = {}
        famous = [i for i in bad if check(first[i], chunk[i], loc, False) is None] if SPLIT_RETRY[0] else []
        other = [i for i in bad if i not in famous]
        jobs = []
        if famous:
            jobs.append((FAMOUS_RETRY[loc], "\n".join(f"{i}|{chunk[i]['name']}|{chunk[i]['cc']}|{chunk[i]['admin1']}" for i in famous)))
        if other:
            jobs.append((SYSTEM[loc], conv + "Places:\n" + "\n".join(f"{line(i, chunk[i])}|{note(i)}" for i in other)))
        with ThreadPoolExecutor(2) as ex:
            outs = list(ex.map(lambda j: ask(*j), jobs))
        for (system, _), (t2, u2) in zip(jobs, outs):
            for k in ("prompt_tokens", "completion_tokens"): usage[k] = usage.get(k, 0) + u2.get(k, 0)
            parsed = parse(t2)
            if system is FAMOUS_RETRY[loc]:
                parsed = {i: (v.split("=")[-1].strip() if v.count("=") == 1 else "") for i, v in parsed.items()}
            got2.update(parsed)
        for i in bad:
            c, a = chunk[i], first[i]
            a2 = fix_twins(got2.get(str(i), ""), loc)
            why2 = check(a2, c, loc, False)
            only_famous = check(a, c, loc, False) is None
            if SPLIT_RETRY[0] and only_famous:
                if a2 and lev(a.lower(), a2.lower()) <= 1: final[i] = a
                elif not why2 and not famous_of(a2, c, loc): final[i] = a2
                else: final[i] = c["name"]
            elif only_famous and not why2 and similarity(c["name"], a2) < similarity(c["name"], a) - 0.1: final[i] = c["name"]
            elif only_famous and (why2 or lev(a.lower(), a2.lower()) <= 1): final[i] = a
            elif why2: final[i] = c["name"]
            else: final[i] = a2
    return final, usage

MODE = ["batch"]
def run_chunk(ch, loc, n):
    return hybrid(ch, loc) if MODE[0] == "hybrid" else batch(ch, loc, n)

ONLY_PLAIN = [False]
def accuracy(k, n, loc):
    order = sorted([c for c in items if not (ONLY_PLAIN[0] and namesake(c))], key=lambda c: c["cc"])
    chunks = [order[i:i + k] for i in range(0, len(order), k)]
    with ThreadPoolExecutor(8) as ex: res = list(ex.map(lambda ch: run_chunk(ch, loc, n), chunks))
    answers = [a for r in res for a in r[0]]
    tokens = sum(r[1].get("prompt_tokens", 0) + r[1].get("completion_tokens", 0) for r in res)
    rows = score_for(order, answers, loc)
    tr = [r for r in rows if r["trap"]]
    (Path(__file__).parent / f"out_Q{k}e{n}_{loc}.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf8")
    subs, lat = substitutions(rows, loc)
    return dict(tok_per_place=round(tokens / len(order), 1), subs=subs, latin=lat, traps_subs=substitutions(tr, loc)[0], exact=sum(r["exact"] for r in rows), near=sum(r["near"] for r in rows), far=sum(r["far"] for r in rows), traps_far=sum(r["far"] for r in tr), n=len(rows))

GROUPS = [4]
def latency(k, n, loc, groups=None):
    groups = groups or GROUPS[0]
    pool = [c for c in items if not (ONLY_PLAIN[0] and namesake(c))]
    pool = pool[::max(1, len(pool) // (groups * 10))][: groups * 10]
    times = []
    for g in range(groups):
        group = pool[g * 10:(g + 1) * 10]
        chunks = [group[i:i + k] for i in range(0, 10, k)]
        t = time.time()
        with ThreadPoolExecutor(len(chunks)) as ex: list(ex.map(lambda ch: run_chunk(ch, loc, n), chunks))
        times.append(time.time() - t)
    return round(statistics.median(times), 2), [round(x, 1) for x in times]

def rescore(path, loc):
    rows = json.loads(Path(path).read_text(encoding="utf8"))
    tr = [r for r in rows if r["trap"]]
    s, l = substitutions(rows, loc)
    return dict(subs=s, latin=l, traps_subs=substitutions(tr, loc)[0], exact=sum(r["exact"] for r in rows), near=sum(r["near"] for r in rows), n=len(rows))

if __name__ == "__main__":
    if sys.argv[1] == "latency":
        GROUPS[0] = 10
        for spec in sys.argv[2:]:
            k, n, loc, *v = spec.split(":"); k, n = int(k), int(n)
            SYSTEM.update(COMPACT2); ONLY_PLAIN[0] = True
            print("latency", spec, latency(k, n, loc), flush=True)
        sys.exit()
    if sys.argv[1] == "rescore":
        for f in sys.argv[2:]: print(f, rescore(f, f.split("_")[-1][:2]))
        sys.exit()
    for spec in sys.argv[1:]:
        k, n, loc, *v = spec.split(":"); k, n = int(k), int(n)
        SYSTEM.update(COMPACT2 if v and v[0] in ("2", "3") else COMPACT)
        SPLIT_RETRY[0] = bool(v and v[0] == "3")
        MODE[0] = "hybrid" if v and v[0] in ("h", "hs") else "batch"
        NS_MODE[0] = "short" if v and v[0] == "hs" else "p"
        ONLY_PLAIN[0] = bool(v and v[0] == "plain")
        if ONLY_PLAIN[0]: SYSTEM.update(COMPACT2)
        if MODE[0] == "hybrid": SYSTEM.update(COMPACT2)
        print(f"Q k={k} examples={n} {loc}:", accuracy(k, n, loc), "latency10", latency(k, n, loc), flush=True)
