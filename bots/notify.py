"""Patyatya mail robot: emails members about new comments on their works and replies to their comments.

Started by the database right after a new comment (supabase_v11.sql), plus every 6 hours as a safety net
(.github/workflows/notify.yml). Standard library only.
Secrets (GitHub -> Settings -> Secrets and variables -> Actions):
  SUPABASE_SERVICE_KEY  the project's secret (service_role) key: only it may read the queue with emails
  SMTP_USER             the Gmail address that sends the letters
  SMTP_PASSWORD         a Gmail "app password" for that address (not the normal password)
One letter per person per run; English first, then Russian.
"""
import json
import os
import smtplib
import sys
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
    text = " ".join(str(text).split())
    return text if len(text) <= n else text[: n - 1] + "…"


def event_lines(e):
    """(English line, Russian line) for one event."""
    title = f"«{e['work_title']}»"
    if e["kind"] == "reply":
        return (f"{e['actor']} replied to your comment under {title}:",
                f"{e['actor']} ответил(а) на ваш комментарий к произведению {title}:")
    return (f"{e['actor']} left a comment on your work {title}:",
            f"{e['actor']} оставил(а) отзыв на ваше произведение {title}:")


def build(name, events):
    actors = sorted({e["actor"] for e in events})
    if len(events) == 1:
        e = events[0]
        subject = (f"{e['actor']} replied to you / ответил(а) вам — Patyatya" if e["kind"] == "reply"
                   else f"New comment on your work / Новый отзыв — Patyatya")
    else:
        subject = f"{len(events)} new comments / новых комментариев — Patyatya"
    en, ru, html_en, html_ru = [], [], [], []
    for e in events:
        link = f"{SITE}#/work/{e['work_id']}"
        l_en, l_ru = event_lines(e)
        quote = short(e["content"])
        en += [l_en, f"  “{quote}”", f"  Read and answer: {link}", ""]
        ru += [l_ru, f"  «{quote}»", f"  Прочитать и ответить: {link}", ""]
        html_en.append(f"<p>{escape(l_en)}<br><i>“{escape(quote)}”</i><br><a href=\"{link}\">Read and answer</a></p>")
        html_ru.append(f"<p>{escape(l_ru)}<br><i>«{escape(quote)}»</i><br><a href=\"{link}\">Прочитать и ответить</a></p>")
    off_en = f"You get these letters because you are a member of Patyatya. To stop them, untick “Email me” in My profile: {SITE}#/profile"
    off_ru = f"Вы получили это письмо как участник Patyatya. Чтобы отключить письма, снимите галочку «Присылать письмо» в профиле: {SITE}#/profile"
    text = "\n".join([f"Dear {name},", ""] + en + ["Patyatya, a small literary club", "", "— — —", "",
                      f"Здравствуйте, {name}!", ""] + ru + ["Patyatya, небольшой литературный клуб", "", "— — —",
                      off_en, off_ru])
    html = (f"<div style=\"font-family:Georgia,serif;font-size:16px;line-height:1.5;color:#23262d\">"
            f"<p>Dear {escape(name)},</p>{''.join(html_en)}<p>Patyatya, a small literary club</p>"
            f"<hr style=\"border:none;border-top:1px solid #ddd\">"
            f"<p>Здравствуйте, {escape(name)}!</p>{''.join(html_ru)}<p>Patyatya, небольшой литературный клуб</p>"
            f"<p style=\"font-size:12px;color:#888\">{escape(off_en)}<br>{escape(off_ru)}</p></div>")
    return subject, text, html


def main():
    needed = ["SUPABASE_SERVICE_KEY", "SMTP_USER", "SMTP_PASSWORD"]
    missing = [n for n in needed if not os.environ.get(n)]
    if missing:
        print("secrets not set yet:", ", ".join(missing), "- skipping")
        return
    queue = rpc("notification_queue") or []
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
    marked = rpc("mark_notified", {"upto": max(e["comment_id"] for e in queue)})
    print(f"sent {sent} letter(s) about {len(queue)} event(s); {marked} comment(s) marked as handled")


if __name__ == "__main__":
    main()
