import json, os, time, statistics
from concurrent.futures import ThreadPoolExecutor
import run
items = [c for c in run.items if c["cc"] in ("LT","PL","US","RO")][:40]
def timed(fn, *a):
    t = time.time(); r = fn(*a); return time.time() - t, r
res = {"batch10": [], "single10_parallel": []}
for k in range(4):
    group = items[k*10:(k+1)*10]
    dt, (ans, u) = timed(run.variant_a, group, "uk")
    res["batch10"].append((dt, u.get("prompt_tokens",0)+u.get("completion_tokens",0)))
    def one(c): return run.variant_d_one(c, "uk")
    t = time.time()
    with ThreadPoolExecutor(10) as ex: out = list(ex.map(one, group))
    dt2 = time.time() - t
    res["single10_parallel"].append((dt2, sum(u.get("prompt_tokens",0)+u.get("completion_tokens",0) for _, u in out)))
for k, v in res.items():
    print(k, "seconds per search:", [round(x,1) for x,_ in v], "median", round(statistics.median(x for x,_ in v),1), "| tokens per search:", [t for _,t in v])
