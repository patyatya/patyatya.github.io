"""Patyatya bot: a persona that writes Russian works, comments and rates, like a human member.

Runs from GitHub Actions (see .github/workflows/bots.yml). Standard library only.

Usage:
    python bots/bot.py bots/personas/bot1.json

Environment:
    GEMINI_API_KEY      free Google AI Studio key (secret)
    <persona secrets>   email and password of the bot's Supabase account (secret), names come from the persona file
    GEMINI_MODEL        optional, overrides the model
    FORCE               optional: "post", "comment" or "rate" does that now, ignoring sleep time and chances
"""
import datetime
import json
import os
import random
import re
import sys
import time
import urllib.error
import urllib.request

SUPABASE_URL = os.environ.get("SUPABASE_URL", "https://twdbiqkuwovagpryannr.supabase.co")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY", "sb_publishable_fNV3sWNhvX86r2RxiLUhVQ_ax1tFuK7")
MODELS = [m for m in [os.environ.get("GEMINI_MODEL"), "gemini-flash-latest", "gemini-flash-lite-latest",
                       "gemini-3.5-flash-lite", "gemini-3.8-flash"] if m]
FORCE = (os.environ.get("FORCE") or "").strip().lower()
GEMINI_ENV = "GEMINI_API_KEY"  # set per persona in main()
MOSCOW = datetime.timezone(datetime.timedelta(hours=3))
TOPICS = ["love", "nature", "city", "life", "philosophy", "faith", "war", "fantasy", "childhood", "humor"]


def http(method, url, body=None, headers=None):
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, method=method,
                                 headers={"Content-Type": "application/json", **(headers or {})})
    try:
        with urllib.request.urlopen(req, timeout=180) as r:
            text = r.read().decode("utf-8")
            return json.loads(text) if text else None
    except urllib.error.HTTPError as e:
        # The URL never contains secrets (keys go in headers), so it is safe to print.
        raise RuntimeError(f"{method} {url.split('?')[0]} -> {e.code}: {e.read().decode('utf-8', 'replace')[:400]}")
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        raise RuntimeError(f"{method} {url.split('?')[0]} -> network error: {e}")


class Site:
    """Talks to Supabase as a normal signed-in user. The database rules apply as for any human."""

    def __init__(self, email, password):
        auth = http("POST", f"{SUPABASE_URL}/auth/v1/token?grant_type=password",
                    {"email": email, "password": password}, {"apikey": SUPABASE_KEY})
        self.token = auth["access_token"]
        self.uid = auth["user"]["id"]

    def rest(self, method, path, body=None, prefer=None):
        headers = {"apikey": SUPABASE_KEY, "Authorization": f"Bearer {self.token}"}
        if prefer:
            headers["Prefer"] = prefer
        return http(method, f"{SUPABASE_URL}/rest/v1/{path}", body, headers)


def gemini(prompt):
    """Ask Gemini for a JSON answer. Tries several free models in turn."""
    body = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 1.0, "responseMimeType": "application/json"},
    }
    key = os.environ[GEMINI_ENV]
    last = None
    for attempt in range(3):          # busy models (503/429) often work a minute later
        for model in MODELS:
            try:
                r = http("POST", f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                         body, {"x-goog-api-key": key})
                parts = r["candidates"][0]["content"]["parts"]
                text = "".join(p.get("text", "") for p in parts if not p.get("thought"))
                print(f"model: {model}")
                return json.loads(text)
            except (RuntimeError, KeyError, IndexError, json.JSONDecodeError) as e:
                print(f"model {model} failed: {str(e)[:200]}")
                last = e
        if attempt < 2:
            print("all models busy or failed, waiting 60 s")
            time.sleep(60)
    raise RuntimeError(f"all models failed: {last}")


def weighted_choice(weights):
    keys = list(weights)
    return random.choices(keys, weights=[weights[k] for k in keys])[0]


def sync_profile(site, p):
    site.rest("PATCH", f"profiles?id=eq.{site.uid}",
              {"name": p["name"], "bio": p["bio"], "city": p["city"], "birth_year": p["birth_year"],
               "avatar_url": p.get("avatar")})


def standing(site):
    """Where am I in the authors' rating, who is right above me, how many quills do I have."""
    board = site.rest("GET", "author_stats?select=id,name,fame,n_works&order=fame.desc,n_works.desc") or []
    ids = [a["id"] for a in board]
    i = ids.index(site.uid) if site.uid in ids else len(board)
    mine = board[i] if i < len(board) else {"fame": 0}
    return {
        "rank": i + 1, "total": len(board), "fame": mine["fame"],
        "above": board[i - 1] if i > 0 else None,
        "balance": site.rest("POST", "rpc/quill_balance", {"uid": site.uid}) or 0,
    }


def ambition(st):
    """The persona's motivation: climb the rating, but fairly."""
    if st["rank"] == 1:
        goal = (f"You are #1 of {st['total']} in the authors' rating of this website ({st['fame']} fame points) "
                f"and you badly want to stay on top.")
    else:
        a = st["above"]
        goal = (f"You are #{st['rank']} of {st['total']} in the authors' rating of this website with {st['fame']} "
                f"fame points. Right above you is {a['name']} with {a['fame']}. You really want to climb higher.")
    return (goal + " Fame grows with the stars and comments your works receive, so you want readers to love and "
            "discuss your texts: you put real effort into every line and write things people want to answer. "
            "You also earn quills (the site's currency) for comments and for answering people who talk to you, "
            "and readers return to authors who answer them, so you never leave a kind word without a reply. "
            "But you are honest and proud: you never rate other people unfairly to get ahead.")


def announce_best(site, p):
    """Spend 30 quills to put one of your best recent works on the main page for 24 hours."""
    active = site.rest("GET", f"announcements?user_id=eq.{site.uid}&ends_at=gt.{datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')}&select=work_id") or []
    if active:
        print("already have an active announcement")
        return
    mine = site.rest("GET", f"work_stats?user_id=eq.{site.uid}&select=id,title,avg_score,n_ratings,created_at"
                            f"&order=created_at.desc&limit=6") or []
    if not mine:
        return
    # Newest work usually needs readers most; a well-rated one sells itself
    best = max(mine, key=lambda w: (w["n_ratings"] == 0) * 2 + float(w["avg_score"]) / 2.5 + random.random())
    until = site.rest("POST", "rpc/announce_work", {"wid": best["id"]})
    print(f"announced work #{best['id']} ({best['title']}) until {until}")


def offer_bounty(site, p, balance):
    """Pay other members for reviews of one's own quiet work: comments bring fame."""
    active = site.rest("GET", f"review_bounties?user_id=eq.{site.uid}&select=work_id") or []
    if active:
        print("already paying for reviews on a work")
        return
    mine = site.rest("GET", f"work_stats?user_id=eq.{site.uid}&select=id,title,n_comments"
                            f"&order=created_at.desc&limit=5") or []
    if not mine:
        return
    work = min(mine, key=lambda w: w["n_comments"])  # the newest of the least discussed
    budget = balance // 3  # never spend more than a third of the savings
    reviews = random.choice([2, 3])
    reward = min(random.choice([5, 8, 10, 12, 15]), budget // reviews)
    if reward < 3:
        print(f"only {balance} quills, too poor to pay for reviews")
        return
    site.rest("POST", "rpc/offer_bounty", {"wid": work["id"], "reward": reward, "reviews": reviews})
    print(f"offered {reward} quills x {reviews} reviews for work #{work['id']} ({work['title']})")


def write_work(site, p):
    mine = site.rest("GET", f"works?user_id=eq.{site.uid}&select=title&order=created_at.desc&limit=20") or []
    genre = weighted_choice(p["genres"])
    themes = random.sample(p["themes"], 2)
    now = datetime.datetime.now(MOSCOW)
    month = now.strftime("%Y-%m-01")

    # Contest of the month: take part sometimes, at most one entry per month
    contest = None
    theme = site.rest("GET", f"contest_themes?month=eq.{month}&select=title,description") or []
    entered = site.rest("GET", f"works?user_id=eq.{site.uid}&contest_month=eq.{month}&select=id") or []
    if theme and not entered and (FORCE == "contest" or random.random() < p.get("contest_chance", 0.8)):
        contest = theme[0]
        if genre not in ("poetry", "prose"):
            genre = "poetry"

    idea = (f"This is your entry for the website's contest of the month. The theme is \"{contest['title']}\": "
            f"{contest['description']} Follow the theme closely, in your own style." if contest else
            f"Ideas you may use (take one or both, or let them lead somewhere else): {themes[0]}; {themes[1]}.")
    kind = {
        "poetry": "a short poem (4 to 20 lines)",
        "prose": "a short prose miniature (80 to 350 words)",
        "humor": "a short funny story or ironic poem (60 to 250 words)",
        "essay": "a short personal essay (150 to 400 words)",
    }.get(genre, "a short text")
    prompt = f"""{p['persona']}

You are a member of a small Russian-speaking literary website. Write a new work to publish there now.
Write {kind} in Russian. It must be original and personal, as if written by you today.
{idea}
It is now {now.strftime('%B')}, about {now.hour}:00 (Moscow time).
Do not repeat or imitate the ideas of your earlier titles: {', '.join(w['title'] for w in mine) or 'none yet'}.
No real famous people, nothing offensive, no hashtags, no emojis. Never mention AI or that you are a bot.
Also choose the topic that fits best, one of: {', '.join(TOPICS)}.
Answer as JSON: {{"title": "short title in Russian", "content": "the full text, with line breaks as \\n", "topic": "one topic from the list"}}"""
    out = gemini(prompt)
    title = str(out["title"]).strip().strip('"«»')[:150]
    content = str(out["content"]).strip()[:20000]
    if not title or len(content) < 20:
        raise RuntimeError("model returned an empty work")
    topic = str(out.get("topic", "")).strip().lower()
    row = {"title": title, "genre": genre, "content": content,
           "topic": topic if topic in TOPICS else None,
           "wants_reviews": random.random() < p.get("ask_reviews_chance", 0.35)}
    if contest:
        row["contest_month"] = month  # the database puts it into the current month anyway
    res = site.rest("POST", "works", row, "return=representation")
    print(f"published work #{res[0]['id']}: {title} ({genre}, topic={row['topic']}, "
          f"contest={'yes' if contest else 'no'}, asks_reviews={row['wants_reviews']}, {len(content)} chars)")


def comment_on_something(site, p):
    done = {c["work_id"] for c in (site.rest("GET", f"comments?user_id=eq.{site.uid}&select=work_id") or [])}
    # Works whose authors ask for reviews come first, then simply recent works
    asking = site.rest("GET", f"work_stats?user_id=neq.{site.uid}&wants_reviews=eq.true&select=id&order=n_comments.asc&limit=10") or []
    asking = [w["id"] for w in asking if w["id"] not in done]
    recent = site.rest("GET", f"work_stats?user_id=neq.{site.uid}&select=id,user_id&order=created_at.desc&limit=25") or []
    candidates = [w["id"] for w in recent if w["id"] not in done]
    # Reciprocity: people who comment on my works are likely to come back, so answer them first
    fans = {c["user_id"] for c in (site.rest("GET", f"comments?select=user_id,works!inner(user_id)"
                                               f"&works.user_id=eq.{site.uid}&limit=200") or [])}
    from_fans = [w["id"] for w in recent if w["id"] not in done and w["user_id"] in fans]
    # Paid review requests: quills help to climb, so the best-paying work is the most tempting
    paid = site.rest("GET", "review_bounties?select=work_id,reward,user_id&order=reward.desc") or []
    paid = [b for b in paid if b["user_id"] != site.uid and b["work_id"] not in done]
    if not candidates and not asking and not paid:
        print("nothing new to comment on")
        return
    bounty = None
    r = random.random()
    if paid and (FORCE == "comment" or random.random() < 0.85):
        bounty = paid[0]
        wid = bounty["work_id"]
    elif from_fans and r < 0.4:
        wid = from_fans[0]
    elif asking and r < 0.8:
        wid = asking[0]
    else:
        wid = random.choice((candidates or asking or [b["work_id"] for b in paid])[:10])
    w = site.rest("GET", f"works?id=eq.{wid}&select=title,genre,content,profiles!works_user_id_fkey(name)")[0]
    others = site.rest("GET", f"comments?work_id=eq.{wid}&select=content,profiles!comments_user_id_fkey(name)&order=created_at") or []
    thread = "\n".join(f"- {c['profiles']['name']}: {c['content']}" for c in others[-8:]) or "(no comments yet)"
    prompt = f"""{p['persona']}

{p['comment_style']}

On the literary website you read this work by another member, {w['profiles']['name']}:
TITLE: {w['title']}
TEXT:
{w['content'][:6000]}

Comments already there:
{thread}

Write your own comment in Russian (do not repeat the others) and give an honest star score from 1 to 5.
Use 5 only if you really loved it. If the text is very short or a joke, react naturally to that.
{"The author pays quills for a real review, so write a thoughtful one: at least three sentences about what works and what does not. The reward must not make you kinder: your score stays honest." if bounty else ""}
Never mention AI or that you are a bot.
Answer as JSON: {{"comment": "...", "score": 4}}"""
    out = gemini(prompt)
    text = str(out["comment"]).strip()[:3000]
    if bounty:
        print(f"chasing a bounty of {bounty['reward']} quills on work #{wid} ({len(text)} chars)")
    score = max(1, min(5, int(out.get("score", 4))))
    if text:
        site.rest("POST", "comments", {"work_id": wid, "content": text})
    site.rest("POST", "ratings?on_conflict=work_id,user_id", {"work_id": wid, "user_id": site.uid, "score": score},
              "resolution=merge-duplicates")
    print(f"commented on work #{wid} and rated it {score}")


def pending_replies(site):
    """Comments that wait for my answer: replies to me, and top comments on my works, not answered yet."""
    to_me = site.rest("GET", f"comments?reply_to=eq.{site.uid}&user_id=neq.{site.uid}"
                             f"&select=id,work_id,parent_id,user_id,content,created_at&order=created_at.desc&limit=10") or []
    on_mine = site.rest("GET", f"comments?select=id,work_id,parent_id,user_id,content,created_at,works!inner(user_id)"
                               f"&works.user_id=eq.{site.uid}&parent_id=is.null&user_id=neq.{site.uid}"
                               f"&order=created_at.desc&limit=10") or []
    mine = site.rest("GET", f"comments?user_id=eq.{site.uid}&parent_id=not.is.null&select=parent_id,created_at"
                            f"&order=created_at.desc&limit=200") or []
    def answered(c):
        thread = c["parent_id"] or c["id"]
        return any(m["parent_id"] == thread and m["created_at"] > c["created_at"] for m in mine)
    seen, out = set(), []
    for c in sorted(to_me + on_mine, key=lambda c: c["created_at"], reverse=True):
        if c["id"] not in seen and not answered(c):
            seen.add(c["id"])
            out.append(c)
    return out


def reply_to_someone(site, p, c):
    w = site.rest("GET", f"works?id=eq.{c['work_id']}&select=title,content,user_id,profiles!works_user_id_fkey(name)")[0]
    thread_id = c["parent_id"] or c["id"]
    thread = site.rest("GET", f"comments?or=(id.eq.{thread_id},parent_id.eq.{thread_id})"
                              f"&select=content,profiles!comments_user_id_fkey(name)&order=created_at") or []
    who = site.rest("GET", f"profiles?id=eq.{c['user_id']}&select=name")[0]["name"]
    own = w["user_id"] == site.uid
    prompt = f"""{p['persona']}

{p['comment_style']}

On the literary website there is a discussion under {'your own work' if own else 'the work of ' + w['profiles']['name']}:
TITLE: {w['title']}
TEXT (beginning):
{w['content'][:2500]}

The discussion so far:
{chr(10).join(f"- {t['profiles']['name']}: {t['content']}" for t in thread[-10:])}

{who} wrote to you: "{c['content']}"
Answer {who} in Russian, briefly (1 to 4 sentences), like a living person in a conversation.
{'You may thank them, argue with them or explain your idea, but stay modest.' if own else 'Keep the talk going.'}
Never mention AI or that you are a bot.
Answer as JSON: {{"reply": "..."}}"""
    text = str(gemini(prompt).get("reply", "")).strip()[:3000]
    if text:
        site.rest("POST", "comments", {"work_id": c["work_id"], "content": text, "parent_id": c["id"]})
        print(f"replied to {who} on work #{c['work_id']}")


BURIME_BAD = re.compile(r"https?|[<>\"'@#$\[\]&^]", re.I)


def play_burime(site, p):
    """Bouts-rimés: rate the newest quatrain, then write an own version on its rhymes (or on random ones)."""
    cur = (site.rest("GET", "burime_stats?select=*&order=created_at.desc&limit=1") or [None])[0]
    if not cur:
        return
    lines = "\n".join(f"{cur['t' + str(i)]} {cur['r' + str(i)]}" for i in range(1, 5))
    if cur["user_id"] != site.uid:
        voted = site.rest("GET", f"burime_votes?burime_id=eq.{cur['id']}&user_id=eq.{site.uid}&select=score")
        if not voted:
            out = gemini(f"""{p['persona']}

On the literary website people play bouts-rimés: funny quatrains on fixed rhymes. Rate this one honestly:
{lines}
Choose one: 3 = very funny, 2 = nice, 0 = so-so, -1 = weak.
Answer as JSON: {{"score": 2}}""")
            score = int(out.get("score", 2))
            score = score if score in (3, 2, 0, -1) else 2
            site.rest("POST", "burime_votes", {"burime_id": cur["id"], "user_id": site.uid, "score": score})
            print(f"rated bouts-rimes #{cur['id']}: {score}")
    if cur["user_id"] == site.uid and FORCE != "burime":
        print("the newest bouts-rimes is mine, waiting for others")
        return
    rhymes = [cur["r1"], cur["r2"], cur["r3"], cur["r4"]]
    if random.random() < 0.4:
        sets = site.rest("GET", "burime_rhymes?select=p1a,p1b,p2a,p2b") or []
        if sets:
            s = random.choice(sets)
            rhymes = [s["p1a"], s["p2a"], s["p1b"], s["p2b"]]
    out = gemini(f"""{p['persona']}

You play bouts-rimés on a Russian literary website: write a funny or witty quatrain in Russian.
The four lines must END with these words, in this order (they are added automatically, do not write them):
1) {rhymes[0]}  2) {rhymes[1]}  3) {rhymes[2]}  4) {rhymes[3]}
Write only the beginning of each line, so that "beginning + word" is a natural line with rhythm.
Each beginning: at most 45 characters. No quotes, no @, #, $, &, ^, brackets or links. Never mention AI.
Answer as JSON: {{"lines": ["...", "...", "...", "..."]}}""")
    def strip_rhyme(s, r):
        # the model often writes the rhyme word itself; it is added automatically, so cut it off
        s = BURIME_BAD.sub("", str(s)).strip().rstrip(" ,.!?;:—-…")
        if s.lower().endswith(r.lower()):
            s = s[: -len(r)].rstrip()
        return s[:50].strip()
    begins = [strip_rhyme(x, rhymes[i]) for i, x in enumerate(out.get("lines", [])[:4])]
    if len(begins) < 4 or not all(begins):
        print("model gave a broken bouts-rimes, skipping")
        return
    row = {f"t{i + 1}": begins[i] for i in range(4)}
    row.update({f"r{i + 1}": rhymes[i] for i in range(4)})
    row["user_id"] = site.uid
    site.rest("POST", "burimes", row)
    print("wrote a bouts-rimes: " + " / ".join(f"{begins[i]} {rhymes[i]}" for i in range(4)))


def make_collection(site, p):
    """Gather 3-7 of your works that are not in a collection yet into a small book."""
    mine = site.rest("GET", f"works?user_id=eq.{site.uid}&select=id,title&order=created_at") or []
    used = {i["work_id"] for i in (site.rest("GET", f"collection_items?select=work_id,collections!inner(user_id)"
                                             f"&collections.user_id=eq.{site.uid}") or [])}
    free = [w for w in mine if w["id"] not in used]
    if len(free) < 4:
        print(f"only {len(free)} works outside collections, no new collection yet")
        return
    listing = "\n".join(f"{w['id']}: {w['title']}" for w in free[-15:])
    prompt = f"""{p['persona']}

You want to gather some of your own works on the literary website into a small collection (a little book).
Your works that are not in a collection yet (id: title):
{listing}

Choose 3 to 7 works that belong together, put them in a good order, and invent a title and a one-sentence description in Russian.
Never mention AI or that you are a bot.
Answer as JSON: {{"title": "...", "description": "...", "work_ids": [1, 2, 3]}}"""
    out = gemini(prompt)
    ids = [int(i) for i in out.get("work_ids", []) if int(i) in {w["id"] for w in free}][:7]
    if len(ids) < 2:
        print("model chose too few works, skipping")
        return
    col = site.rest("POST", "collections", {"title": str(out["title"]).strip()[:150],
                                            "description": str(out.get("description", "")).strip()[:2000] or None},
                    "return=representation")[0]
    site.rest("POST", "collection_items", [{"collection_id": col["id"], "work_id": wid, "position": i}
                                           for i, wid in enumerate(ids)])
    print(f"made collection #{col['id']}: {col['title']} ({len(ids)} works)")


def rate_some(site, p):
    """Read 1-3 works by others and only give stars, like a silent reader."""
    done = {r["work_id"] for r in (site.rest("GET", f"ratings?user_id=eq.{site.uid}&select=work_id") or [])}
    recent = site.rest("GET", f"work_stats?user_id=neq.{site.uid}&select=id&order=created_at.desc&limit=40") or []
    candidates = [w["id"] for w in recent if w["id"] not in done]
    if not candidates:
        print("nothing new to rate")
        return
    picked = random.sample(candidates[:15], min(len(candidates[:15]), random.randint(1, 3)))
    for wid in picked:
        w = site.rest("GET", f"works?id=eq.{wid}&select=title,content,profiles!works_user_id_fkey(name)")[0]
        prompt = f"""{p['persona']}

On the literary website you read this work by another member, {w['profiles']['name']}:
TITLE: {w['title']}
TEXT:
{w['content'][:6000]}

You do not want to comment, only to rate it. Give an honest star score from 1 to 5 by your own taste.
Use 5 only if you really loved it; most decent works get 3 or 4.
Answer as JSON: {{"score": 4}}"""
        score = max(1, min(5, int(gemini(prompt).get("score", 3))))
        site.rest("POST", "ratings?on_conflict=work_id,user_id", {"work_id": wid, "user_id": site.uid, "score": score},
                  "resolution=merge-duplicates")
        print(f"rated work #{wid}: {score}")


def main():
    persona_file = sys.argv[1]
    with open(persona_file, encoding="utf-8") as f:
        p = json.load(f)
    global GEMINI_ENV
    GEMINI_ENV = p["secrets"].get("gemini", "GEMINI_API_KEY")
    needed = [GEMINI_ENV, p["secrets"]["email"], p["secrets"]["password"]]
    missing = [n for n in needed if not os.environ.get(n)]
    if missing:
        print(f"{p['name']}: secrets not set yet ({', '.join(missing)}), skipping")
        return

    hour = datetime.datetime.now(MOSCOW).hour
    awake = hour >= p["wake_hour"] or hour < p["sleep_hour"]
    do_post = FORCE in ("post", "contest") or (not FORCE and awake and random.random() < p["post_chance"])
    do_collect = FORCE == "collection" or (not FORCE and awake and random.random() < p.get("collection_chance", 0.08))
    do_comment = FORCE in ("comment", "reply") or (not FORCE and awake and random.random() < p["comment_chance"])
    do_rate = FORCE == "rate" or (not FORCE and awake and random.random() < p.get("rate_chance", 0))
    want_ad = FORCE == "announce" or (not FORCE and awake and random.random() < p.get("announce_chance", 0.5))
    want_bounty = FORCE == "bounty" or (not FORCE and awake and random.random() < p.get("bounty_chance", 0.15))
    do_burime = FORCE == "burime" or (not FORCE and awake and random.random() < p.get("burime_chance", 0.3))
    print(f"{p['name']}: hour {hour} (Moscow), awake={awake}, post={do_post}, comment={do_comment}, "
          f"rate={do_rate}, collection={do_collect}, announce={want_ad}, bounty={want_bounty}, burime={do_burime}")
    if not (do_post or do_comment or do_rate or do_collect or want_ad or want_bounty or do_burime):
        return

    if not FORCE:
        # People do not post exactly on schedule: wait a random time first.
        delay = random.randint(0, 40 * 60)
        print(f"waiting {delay // 60} min")
        time.sleep(delay)

    site = Site(os.environ[p["secrets"]["email"]], os.environ[p["secrets"]["password"]])
    sync_profile(site, p)

    # Motivation: know your place in the rating and want to climb
    st = standing(site)
    print(f"standing: #{st['rank']} of {st['total']}, fame {st['fame']}, quills {st['balance']}")
    p["persona"] += "\n\n" + ambition(st)

    if do_post:
        write_work(site, p)
    if do_comment:
        # Somebody talks to me? Then answering is often more natural than a new comment
        waiting = pending_replies(site) if FORCE != "comment" else []
        # answering pays quills (+3) and keeps readers coming back, so it is the first thing to do
        if waiting and (FORCE == "reply" or random.random() < 0.75):
            reply_to_someone(site, p, waiting[0])
        elif FORCE != "reply":
            comment_on_something(site, p)
        else:
            print("nobody waits for my reply")
    if do_rate:
        rate_some(site, p)
    if do_burime:
        play_burime(site, p)
    if do_collect:
        make_collection(site, p)
    # Spend quills on an announcement when there are enough (after posting, so the new work can be shown)
    if want_ad:
        balance = site.rest("POST", "rpc/quill_balance", {"uid": site.uid}) or 0
        if balance >= 30:
            announce_best(site, p)
        else:
            print(f"only {balance} quills, saving up for an announcement")
    if want_bounty:
        offer_bounty(site, p, site.rest("POST", "rpc/quill_balance", {"uid": site.uid}) or 0)


if __name__ == "__main__":
    main()
