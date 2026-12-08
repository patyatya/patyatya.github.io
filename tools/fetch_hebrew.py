"""Download Hebrew poetry for the bouts-rimes word suggester.
1) All poetry from the Ben-Yehuda Project public-domain dump (txt_stripped = without niqqud).
2) Tehillim (Psalms) from Sefaria, niqqud and cantillation removed.
Usage: python -I fetch_hebrew.py <catalogue.csv> <out_dir>
"""
import concurrent.futures as cf
import csv
import json
import os
import re
import sys
import time
import urllib.request

UA = {"User-Agent": "poetry-ngram-builder/0.1 (personal, non-commercial)"}
CAT, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
RAW = "https://raw.githubusercontent.com/projectbenyehuda/public_domain_dump/master/txt_stripped{}.txt"
MARKS = re.compile(r"[֑-ֽֿ-ׇ]")   # cantillation + niqqud (keeps maqaf U+05BE)


def get(url, tries=4):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read().decode("utf-8", "replace")
        except Exception:  # noqa: BLE001
            if k == tries - 1:
                return None
            time.sleep(3 * (k + 1))


# ---------- Ben-Yehuda ----------
with open(CAT, encoding="utf-8") as f:
    rows = [r for r in csv.DictReader(f) if r["genre"].endswith("poetry")]
print(f"ben-yehuda: {len(rows)} poems in the catalogue", flush=True)
ok = 0
with open(os.path.join(OUT, "benyehuda.txt"), "w", encoding="utf-8") as out, \
        cf.ThreadPoolExecutor(8) as pool:
    for n, text in enumerate(pool.map(lambda r: get(RAW.format(r["path"])), rows)):
        if text:
            out.write(MARKS.sub("", text).strip() + "\n\n")
            ok += 1
        if n % 1000 == 0:
            print(f"  {n}: {ok} ok", flush=True)
print(f"ben-yehuda: {ok} downloaded", flush=True)

# ---------- Tehillim ----------
with open(os.path.join(OUT, "tehillim.txt"), "w", encoding="utf-8") as out:
    for ch in range(1, 151):
        raw = get(f"https://www.sefaria.org/api/texts/Psalms.{ch}?context=0&commentary=0")
        if not raw:
            print(f"tehillim {ch}: failed")
            continue
        for verse in json.loads(raw).get("he", []):
            v = re.sub(r"<[^>]+>|&[a-z]+;|\{[^}]*\}", " ", verse)
            v = MARKS.sub("", v).replace("׀", " ").replace("׃", "")
            out.write(" ".join(v.split()) + "\n")
        out.write("\n")
        time.sleep(0.3)
print("tehillim: done")
