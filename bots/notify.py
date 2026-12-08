"""Patyatya mail robot: emails members about new comments on their works, replies to their comments,
and gifts of quills.

Started by the database right after a new comment or gift (supabase_v11.sql, supabase_v13.sql),
plus every 6 hours as a safety net (.github/workflows/notify.yml). Standard library only.
Secrets (GitHub -> Settings -> Secrets and variables -> Actions; names as mapped in notify.yml):
  SUPABASE_SERVICE_KEY  the project's secret (service_role) key: only it may read the queues with emails
  SMTP_USER             the Gmail address that sends the letters
  SMTP_PASSWORD         a Gmail "app password" for that address (not the normal password)
One letter per person per run; English first, then Russian, then Hebrew (right to left).
"""
import json
import os
import smtplib
import sys
import urllib.error
import urllib.request
from email.message import EmailMessage
from email.utils import formataddr
from html import escape

SUPABASE_URL = "https://twdbiqkuwovagpryannr.supabase.co"
SITE = "https://patyatya.github.io/"


def rpc(name, body=None):
    key = os.environ["SUPABASE_SERVICE_KEY"]
    headers = {"apikey": key, "Content-Type": "application/json"}
    if key.startswith("eyJ"):  # old-style JWT key
        headers["Authorization"] = "Bearer " + key
    req = urllib.request.Request(f"{SUPABASE_URL}/rest/v1/rpc/{name}", data=json.dumps(body or {}).encode(),
                                 headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode() or "null")


def short(text, n=300):
    text = " ".join(str(text or "").split())
    return text if len(text) <= n else text[: n - 1] + "…"


def ru_quills(n):
    a, b = abs(n) % 100, abs(n) % 10
    word = "тубриков" if 10 < a < 20 else "тубрик" if b == 1 else "тубрика" if 2 <= b <= 4 else "тубриков"
    return f"{n} {word}"


def he_quills(n):
    return "נוצה אחת" if n == 1 else f"{n} נוצות"


def event_lines(e):
    """{lang: (line, quote, link text, link)} for one event."""
    a = e["actor"]
    if e["kind"] == "gift":
        link = f"{SITE}#/wallet"
        n = e["amount"]
        return {
            "en": (f"{a} gave you a gift: {n} quill{'s' if n != 1 else ''} 🪶", e["note"], "See my quills", link),
            "ru": (f"{a} подарил(а) вам {ru_quills(n)} 🪶", e["note"], "Мои тубрики", link),
            "he": (f"{a} שלח/ה לך מתנה: {he_quills(n)} 🪶", e["note"], "לנוצות שלי", link),
        }
    link = f"{SITE}#/work/{e['work_id']}"
    title = e["work_title"]
    if e["kind"] == "reply":
        return {
            "en": (f"{a} replied to your comment under «{title}»:", e["content"], "Read and answer", link),
            "ru": (f"{a} ответил(а) на ваш комментарий к произведению «{title}»:", e["content"], "Прочитать и ответить", link),
            "he": (f"{a} השיב/ה לתגובה שלך על «{title}»:", e["content"], "לקריאה ולתשובה", link),
        }
    return {
        "en": (f"{a} left a comment on your work «{title}»:", e["content"], "Read and answer", link),
        "ru": (f"{a} оставил(а) отзыв на ваше произведение «{title}»:", e["content"], "Прочитать и ответить", link),
        "he": (f"{a} השאיר/ה תגובה על היצירה שלך «{title}»:", e["content"], "לקריאה ולתשובה", link),
    }


HELLO = {"en": "Dear {name},", "ru": "Здравствуйте, {name}!", "he": "שלום {name},"}
SIGN = {"en": "Patyatya, a small literary club", "ru": "Patyatya, небольшой литературный клуб",
        "he": "Patyatya, מועדון ספרותי קטן"}
OFF = {
    "en": f"You get these letters because you are a member of Patyatya. To stop them, untick “Email me” in My profile: {SITE}#/profile",
    "ru": f"Вы получили это письмо как участник Patyatya. Чтобы отключить письма, снимите галочку «Присылать письма» в профиле: {SITE}#/profile",
    "he": f"קיבלת את המכתב כי את/ה חבר/ה ב-Patyatya. כדי להפסיק, בטלו את הסימון «לשלוח לי מייל» בפרופיל: {SITE}#/profile",
}
QUOTES = {"en": ("“", "”"), "ru": ("«", "»"), "he": ("«", "»")}


def subject_for(events):
    kinds = {e["kind"] for e in events}
    if len(events) == 1 and kinds == {"gift"}:
        return "You got a gift / Вам подарок / קיבלת מתנה — Patyatya"
    if len(events) == 1 and kinds == {"reply"}:
        return f"{events[0]['actor']} replied to you / ответил(а) вам / השיב/ה לך — Patyatya"
    if len(events) == 1:
        return "New comment on your work / Новый отзыв / תגובה חדשה — Patyatya"
    return f"News from Patyatya / Новости Patyatya / חדשות מ-Patyatya ({len(events)})"


def build(name, events):
    parts_text, parts_html = [], []
    for lang in ("en", "ru", "he"):
        q1, q2 = QUOTES[lang]
        text = [HELLO[lang].format(name=name), ""]
        html = [f"<p>{escape(HELLO[lang].format(name=name))}</p>"]
        for e in events:
            line, quote, link_text, link = event_lines(e)[lang]
            text.append(line)
            piece = f"{escape(line)}"
            if quote:
                text.append(f"  {q1}{short(quote)}{q2}")
                piece += f"<br><i>{q1}{escape(short(quote))}{q2}</i>"
            text += [f"  {link_text}: {link}", ""]
            html.append(f"<p>{piece}<br><a href=\"{link}\">{escape(link_text)}</a></p>")
        text.append(SIGN[lang])
        html.append(f"<p>{escape(SIGN[lang])}</p>")
        parts_text.append("\n".join(text))
        rtl = ' dir="rtl" style="text-align:right"' if lang == "he" else ""
        parts_html.append(f"<div{rtl}>{''.join(html)}</div>")
    off_text = "\n".join(OFF[k] for k in ("en", "ru", "he"))
    off_html = "<br>".join(("<span dir='rtl'>" if k == "he" else "<span>") + escape(OFF[k]) + "</span>"
                           for k in ("en", "ru", "he"))
    text = "\n\n— — —\n\n".join(parts_text) + "\n\n— — —\n" + off_text
    hr = "<hr style=\"border:none;border-top:1px solid #ddd\">"
    html = (f"<div style=\"font-family:Georgia,serif;font-size:16px;line-height:1.5;color:#23262d\">"
            f"{hr.join(parts_html)}{hr}<p style=\"font-size:12px;color:#888\">{off_html}</p></div>")
    return subject_for(events), text, html


def main():
    needed = ["SUPABASE_SERVICE_KEY", "SMTP_USER", "SMTP_PASSWORD"]
    missing = [n for n in needed if not os.environ.get(n)]
    if missing:
        print("secrets not set yet:", ", ".join(missing), "- skipping")
        return
    comments = rpc("notification_queue") or []
    try:
        gifts = rpc("gift_queue") or []
    except urllib.error.HTTPError as ex:      # supabase_v13.sql not run yet
        print(f"gift queue not available ({ex.code}) - only comments")
        gifts = []
    for g in gifts:
        g["kind"] = "gift"
    queue = sorted(comments + gifts, key=lambda e: e["created_at"])
    if not queue:
        print("nothing to send")
        return
    by_person = {}
    for e in queue:
        by_person.setdefault(e["email"], {"name": e["recipient"], "events": []})["events"].append(e)
    sender = os.environ["SMTP_USER"]
    sent = 0
    with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=60) as smtp:
        smtp.login(sender, os.environ["SMTP_PASSWORD"])
        for email, p in by_person.items():
            subject, text, html = build(p["name"], p["events"])
            msg = EmailMessage()
            msg["Subject"] = subject
            msg["From"] = formataddr(("Patyatya", sender))
            msg["To"] = email
            msg.set_content(text)
            msg.add_alternative(html, subtype="html")
            try:
                smtp.send_message(msg)
                sent += 1
            except smtplib.SMTPException as ex:
                print(f"could not send to one member: {ex}", file=sys.stderr)
    marked = 0
    if comments:
        marked += rpc("mark_notified", {"upto": max(e["comment_id"] for e in comments)})
    if gifts:
        marked += rpc("mark_gifts_notified", {"upto": max(e["gift_id"] for e in gifts)})
    print(f"sent {sent} letter(s) about {len(queue)} event(s); {marked} item(s) marked as handled")


if __name__ == "__main__":
    main()
