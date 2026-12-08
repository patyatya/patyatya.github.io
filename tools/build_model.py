"""Build a tiny next-word model (bigrams + trigrams) from poetry, for the bouts-rimes suggester.
Output JSON: {"w": [words, most frequent first], "s": [indexes of words that often start a line],
              "n": [[indexes of the likely next words] for each word in w],
              "t": {"i,j": [indexes of the likely words after the pair w[i] w[j]]}  (frequent pairs only)}
Only word statistics are stored, not the poems.
Usage: python -I build_model.py <corpus_dir> <lang ru|en|he> <out.json> [vocab] [k] [pairs]
"""
import collections
import glob
import json
import os
import re
import sys

src, lang, out = sys.argv[1], sys.argv[2], sys.argv[3]
VOCAB = int(sys.argv[4]) if len(sys.argv) > 4 else 15000
K = int(sys.argv[5]) if len(sys.argv) > 5 else 12
PAIRS = int(sys.argv[6]) if len(sys.argv) > 6 else 40000   # how many word pairs get their own list
K3 = 6                                                    # words kept after each pair
MAXTOK = 24 if lang == "he" else 16                       # Tehillim verses are long

if lang == "ru":
    WORD = re.compile(r"[а-яё]+(?:-[а-яё]+)*")
elif lang == "he":
    WORD = re.compile(r"[א-ת]+(?:[\"'׳״][א-ת]+)*")   # Hebrew letters (maqaf splits words)
else:
    WORD = re.compile(r"[a-z]+(?:'[a-z]+)*")

uni = collections.Counter()
bi = collections.defaultdict(collections.Counter)
tri = collections.defaultdict(collections.Counter)
START = "^"
lines = 0
for path in glob.glob(os.path.join(src, lang, "*.txt")):
    with open(path, encoding="utf-8") as f:
        for line in f:
            if "http" in line or "פרויקט בן" in line:   # links and the Ben-Yehuda credit line under every text
                continue
            low = line.lower().replace("ё", "е").replace("’", "'")
            toks = WORD.findall(low)
            if len(toks) < 2 or len(toks) > MAXTOK:  # skip titles, empty and prose-like lines
                continue
            lines += 1
            uni.update(toks)
            prev2, prev = None, START
            for tk in toks:
                bi[prev][tk] += 1
                if prev2 is not None:
                    tri[(prev2, prev)][tk] += 1
                prev2, prev = prev, tk

words = [w for w, c in uni.most_common(VOCAB) if c >= 2]
index = {w: i for i, w in enumerate(words)}


def nexts(prev):
    return [index[w] for w, c in bi[prev].most_common(K * 3) if w in index and c >= 2][:K]


pairs = sorted(((sum(c.values()), p) for p, c in tri.items() if p[0] in index and p[1] in index), reverse=True)
t = {}
for total, (a, b) in pairs:
    if total < 3 or len(t) >= PAIRS:
        break
    nx = [index[w] for w, c in tri[(a, b)].most_common(K3 * 2) if w in index and c >= 2][:K3]
    if nx:
        t[f"{index[a]},{index[b]}"] = nx
model = {"w": words, "s": nexts(START)[:K], "n": [nexts(w) for w in words], "t": t}
with open(out, "w", encoding="utf-8") as f:
    json.dump(model, f, ensure_ascii=False, separators=(",", ":"))
print(f"{lang}: {lines} lines, {len(uni)} different words, kept {len(words)}, {len(t)} pairs, "
      f"file {os.path.getsize(out) // 1024} KB")
