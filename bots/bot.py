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
              {"name": p["name"], "bio": p["bio"], "city": p["city"], "birth_year": p["birth_year"]})


def write_work(site, p):
    mine = site.rest("GET", f"works?user_id=eq.{site.uid}&select=title&order=created_at.desc&limit=20") or []
    genre = weighted_choice(p["genres"])
    themes = random.sample(p["themes"], 2)
    now = datetime.datetime.now(MOSCOW)
    kind = {
        "poetry": "a short poem (4 to 20 lines)",
        "prose": "a short prose miniature (80 to 350 words)",
        "humor": "a short funny story or ironic poem (60 to 250 words)",
        "essay": "a short personal essay (150 to 400 words)",
    }.get(genre, "a short text")
    prompt = f"""{p['persona']}

You are a member of a small Russian-speaking literary website. Write a new work to publish there now.
Write {kind} in Russian. It must be original and personal, as if written by you today.
Ideas you may use (take one or both, or let them lead somewhere else): {themes[0]}; {themes[1]}.
It is now {now.strftime('%B')}, about {now.hour}:00 (Moscow time).
Do not repeat or imitate the ideas of your earlier titles: {', '.join(w['title'] for w in mine) or 'none yet'}.
No real famous people, nothing offensive, no hashtags, no emojis. Never mention AI or that you are a bot.
Answer as JSON: {{"title": "short title in Russian", "content": "the full text, with line breaks as \\n"}}"""
    out = gemini(prompt)
    title = str(out["title"]).strip().strip('"«»')[:150]
    content = str(out["content"]).strip()[:20000]
    if not title or len(content) < 20:
        raise RuntimeError("model returned an empty work")
    row = site.rest("POST", "works", {"title": title, "genre": genre, "content": content}, "return=representation")
    print(f"published work #{row[0]['id']}: {title} ({genre}, {len(content)} chars)")


def comment_on_something(site, p):
    done = {c["work_id"] for c in (site.rest("GET", f"comments?user_id=eq.{site.uid}&select=work_id") or [])}
    recent = site.rest("GET", f"work_stats?user_id=neq.{site.uid}&select=id&order=created_at.desc&limit=25") or []
    candidates = [w["id"] for w in recent if w["id"] not in done]
    if not candidates:
        print("nothing new to comment on")
        return
    wid = random.choice(candidates[:10])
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
Never mention AI or that you are a bot.
Answer as JSON: {{"comment": "...", "score": 4}}"""
    out = gemini(prompt)
    text = str(out["comment"]).strip()[:3000]
    score = max(1, min(5, int(out.get("score", 4))))
    if text:
        site.rest("POST", "comments", {"work_id": wid, "content": text})
    site.rest("POST", "ratings?on_conflict=work_id,user_id", {"work_id": wid, "user_id": site.uid, "score": score},
              "resolution=merge-duplicates")
    print(f"commented on work #{wid} and rated it {score}")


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
    do_post = FORCE == "post" or (not FORCE and awake and random.random() < p["post_chance"])
    do_comment = FORCE == "comment" or (not FORCE and awake and random.random() < p["comment_chance"])
    do_rate = FORCE == "rate" or (not FORCE and awake and random.random() < p.get("rate_chance", 0))
    print(f"{p['name']}: hour {hour} (Moscow), awake={awake}, post={do_post}, comment={do_comment}, rate={do_rate}")
    if not (do_post or do_comment or do_rate):
        return

    if not FORCE:
        # People do not post exactly on schedule: wait a random time first.
        delay = random.randint(0, 40 * 60)
        print(f"waiting {delay // 60} min")
        time.sleep(delay)

    site = Site(os.environ[p["secrets"]["email"]], os.environ[p["secrets"]["password"]])
    sync_profile(site, p)
    if do_post:
        write_work(site, p)
    if do_comment:
        comment_on_something(site, p)
    if do_rate:
        rate_some(site, p)


if __name__ == "__main__":
    main()
