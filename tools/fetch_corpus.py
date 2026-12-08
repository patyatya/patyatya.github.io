"""Download public-domain poetry for the bouts-rimes word suggester.
Russian: ru.wikisource category "Стихотворения", only text inside <poem>, modern spelling only.
English: classic poetry books from Project Gutenberg.
Usage: python -I fetch_corpus.py <out_dir> [max_ru_batches]
"""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

UA = {"User-Agent": "poetry-ngram-builder/0.1 (personal, non-commercial)"}
OUT = sys.argv[1]
MAX_BATCHES = int(sys.argv[2]) if len(sys.argv) > 2 else 120
RU_ONLY = len(sys.argv) > 3 and sys.argv[3] == "ru-only"     # skip English; write ru/wikisource_full.txt
os.makedirs(os.path.join(OUT, "ru"), exist_ok=True)
os.makedirs(os.path.join(OUT, "en"), exist_ok=True)


def get(url):
    for attempt in range(6):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as ex:
            if ex.code != 429 or attempt == 5:
                raise
            wait = int(ex.headers.get("Retry-After") or 0) or 10 * (attempt + 1)
            print(f"  server busy, waiting {wait} s", flush=True)
            time.sleep(wait)


# ---------- Russian ----------
OLD = re.compile(r"[ѣіѳѵ]|ъ\b", re.I)          # pre-1918 spelling
POEM = re.compile(r"<poem[^>]*>(.*?)</poem>", re.S | re.I)


def modernize(t):
    """Pre-1918 spelling -> modern, good enough for word statistics."""
    for a, b in (("ѣ", "е"), ("Ѣ", "Е"), ("і", "и"), ("І", "И"), ("ѳ", "ф"), ("Ѳ", "Ф"), ("ѵ", "и"), ("Ѵ", "И")):
        t = t.replace(a, b)
    t = re.sub(r"(?<=[бвгджзклмнпрстфхцчшщБВГДЖЗКЛМНПРСТФХЦЧШЩ])[ъЪ](?![а-яА-Я])", "", t)   # final hard sign
    t = re.sub(r"\b(?!благо\b)([а-яА-Я]{2,})аго\b", r"\1ого", t)          # добраго -> доброго
    t = re.sub(r"\b([а-яА-Я]{2,})яго\b", r"\1его", t)                       # синяго -> синего
    t = re.sub(r"\bея\b", "ее", t)
    return t


def clean_wiki(t):
    t = re.sub(r"<ref[^>]*>.*?</ref>|<ref[^>]*/>", "", t, flags=re.S)
    t = re.sub(r"\{\{[^{}]*\}\}", "", t)
    t = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", t)
    t = re.sub(r"<[^>]+>", "", t)
    t = re.sub(r"'{2,}", "", t)
    return t


ru_out = open(os.path.join(OUT, "ru", "wikisource_full.part" if RU_ONLY else "wikisource.txt"), "w", encoding="utf-8")
params = {"action": "query", "format": "json", "generator": "categorymembers",
          "gcmtitle": "Категория:Стихотворения", "gcmlimit": "50", "gcmnamespace": "0",
          "prop": "revisions", "rvprop": "content", "rvslots": "main"}
kept = skipped = old = 0
for batch in range(MAX_BATCHES):
    data = json.loads(get("https://ru.wikisource.org/w/api.php?" + urllib.parse.urlencode(params)))
    for p in (data.get("query", {}).get("pages", {}) or {}).values():
        try:
            text = p["revisions"][0]["slots"]["main"]["*"]
        except (KeyError, IndexError):
            continue
        poems = POEM.findall(text)
        body = "\n".join(clean_wiki(x) for x in poems)
        if not body.strip():
            skipped += 1
            continue
        if OLD.search(body):
            body = modernize(body)
            old += 1
        ru_out.write(body.strip() + "\n\n")
        kept += 1
    ru_out.flush()
    if "continue" not in data:
        break
    params.update(data["continue"])
    if batch % 10 == 0:
        print(f"  batch {batch}: kept {kept}", flush=True)
    time.sleep(1.5)
ru_out.close()
print(f"ru: kept {kept} pages ({old} converted from old spelling), skipped {skipped} (no <poem>)")
if RU_ONLY:
    sys.exit(0)

# ---------- English ----------
GUTENBERG = {
    1041: "Shakespeare, Sonnets", 1322: "Whitman, Leaves of Grass", 12242: "Dickinson, Poems I",
    2678: "Dickinson, Poems II", 2679: "Dickinson, Poems III", 26: "Milton, Paradise Lost",
    23684: "Keats, Poems 1817", 21700: "Byron, Don Juan", 8601: "Tennyson, Idylls",
    10031: "Poe, Poems", 1365: "Longfellow, Hiawatha", 574: "Blake, Songs",
    9622: "Wordsworth/Coleridge, Lyrical Ballads", 4800: "Shelley, Complete Poetical Works",
    5402: "Kipling, Departmental Ditties", 13: "Carroll, Hunting of the Snark",
}
for gid, name in GUTENBERG.items():
    try:
        raw = get(f"https://www.gutenberg.org/cache/epub/{gid}/pg{gid}.txt").decode("utf-8", "replace")
    except Exception as ex:  # noqa: BLE001
        print(f"en: {gid} {name}: failed ({ex})")
        continue
    title = re.search(r"Title:\s*(.+)", raw)
    s = raw.find("*** START OF")
    e = raw.find("*** END OF")
    body = raw[raw.find("\n", s) + 1: e if e > 0 else None] if s >= 0 else raw
    with open(os.path.join(OUT, "en", f"pg{gid}.txt"), "w", encoding="utf-8") as f:
        f.write(body)
    print(f"en: {gid} expected '{name}', got '{title.group(1).strip() if title else '?'}', {len(body)//1024} KB")
    time.sleep(1)
