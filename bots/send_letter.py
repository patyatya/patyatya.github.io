"""Send one letter through the Patyatya mail robot (Gmail SMTP), started by hand from
.github/workflows/send-letter.yml. The recipient, subject and body come from repository secrets
(LETTER_TO, LETTER_SUBJECT, LETTER_HTML, LETTER_TEXT), so nothing of the letter appears in the public logs.
Delete those secrets after the letter is sent. Standard library only.
"""
import os
import smtplib
from email.message import EmailMessage
from email.utils import formataddr


def main():
    sender = os.environ["SMTP_USER"]
    msg = EmailMessage()
    msg["From"] = formataddr(("Patyatya", sender))
    msg["To"] = os.environ["LETTER_TO"]
    msg["Subject"] = os.environ["LETTER_SUBJECT"]
    msg.set_content(os.environ.get("LETTER_TEXT") or "See the HTML version of this letter.")
    if os.environ.get("LETTER_HTML"):
        msg.add_alternative(os.environ["LETTER_HTML"], subtype="html")
    with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=60) as smtp:
        smtp.login(sender, os.environ["SMTP_PASSWORD"])
        smtp.send_message(msg)
    print("Letter sent.")


if __name__ == "__main__":
    main()
