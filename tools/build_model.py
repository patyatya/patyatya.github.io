"""Build a tiny next-word model (bigrams) from poetry, for the bouts-rimes suggester.
Output JSON: {"w": [words, most frequent first], "s": [indexes of words that often start a line],
              "n": [[indexes of the likely next words] for each word in w]}
Only word statistics are stored, not the poems.
Usage: python -I build_model.py <corpus_dir> <lang ru|en> <out.json> [vocab] [k]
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

if lang == "ru":
    WORD = re.compile(r"[а-яё]+(?:-[а-яё]+)*")
else:
    WORD = re.compile(r"[a-z]+(?:'[a-z]+)*")

uni = collections.Counter()
bi = collections.defaultdict(collections.Counter)
START = "^"
lines = 0
for path in glob.glob(os.path.join(src, lang, "*.txt")):
    with open(path, encoding="utf-8") as f:
        for line in f:
            low = line.lower().replace("ё", "е").replace("’", "'")
            toks = WORD.findall(low)
            if len(toks) < 2 or len(toks) > 16:      # skip titles, empty and prose-like lines
                continue
            lines += 1
            uni.update(toks)
            prev = START
            for tk in toks:
                bi[prev][tk] += 1
                prev = tk

words = [w for w, c in uni.most_common(VOCAB) if c >= 2]
index = {w: i for i, w in enumerate(words)}


def nexts(prev):
    return [index[w] for w, c in bi[prev].most_common(K * 3) if w in index and c >= 2][:K]


model = {"w": words, "s": nexts(START)[:K], "n": [nexts(w) for w in words]}
with open(out, "w", encoding="utf-8") as f:
    json.dump(model, f, ensure_ascii=False, separators=(",", ":"))
print(f"{lang}: {lines} lines, {len(uni)} different words, kept {len(words)}, "
      f"file {os.path.getsize(out) // 1024} KB")
