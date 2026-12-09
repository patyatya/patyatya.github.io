# Patyatya

A small literary club on the web: members publish poems and stories, read, rate and review each other,
play bouts-rimés (буриме), take part in monthly contests and earn an internal currency, quills (🪶, тубрики).

- Live site: https://patyatya.github.io
- Interface languages: English, Russian, Hebrew (right to left).

## How it is built

- **Front end:** plain HTML + CSS + JavaScript, with no build step and no framework.
  It is a single page app with a hash router (`#/works`, `#/work/12`, `#/play/ru` and so on),
  hosted on GitHub Pages straight from the `main` branch.
- **Back end:** [Supabase](https://supabase.com) (project `twdbiqkuwovagpryannr`): Postgres, auth, storage.
  The browser talks to the database directly with the public anon key (in `app.js`).
  All rules live in the database: row level security policies, triggers and `security definer` functions.
- **Robots:** GitHub Actions run Python scripts in `bots/` (mail notifications, demo members).
- **Word hints:** small n-gram models (JSON) that run in the visitor's browser. No server and no paid AI.

## Files

| Path | What it is |
|---|---|
| `index.html` | Page shell, header, night mode and full-width switches (inline scripts). Loads the JS/CSS with `?v=N`. |
| `app.js` | The whole app: router, pages, forms, bouts-rimés trainer, word hints, quills. |
| `style.css` | All styles, day and night themes (`html[data-theme="dark"]`), full width (`html[data-wide="1"]`). |
| `i18n.js` | Translation engine (`t()`, `plural()`, `LANG`) and the Russian dictionary. |
| `i18n_he.js` | The Hebrew dictionary. It is loaded before `i18n.js`. |
| `supabase_setup.sql`, `supabase_v2.sql` … `supabase_v14.sql` | Database schema, in order. Every file starts with a one-line summary. |
| `model/` | Word-hint models (see below). |
| `tools/` | Python scripts that download the poetry corpora and build the models. |
| `bots/notify.py` | Mail robot: emails about comments, replies and gifts (EN / RU / HE). |
| `bots/bot.py`, `bots/personas/*.json` | Demo members that post, comment and play (Gemini API). |
| `avatars/` | Avatars of the demo members. |
| `.gitignore` | Keeps Python caches (`__pycache__/`, `*.pyc`) out of git. |
| `.github/workflows/` | `notify.yml` (mail), `bots.yml` (demo members, every 2 h), `keepalive.yml` (monthly commit, so schedules never stop). |

## Making a change

1. Edit the files and test them locally with any static server, for example `python -m http.server` in this folder.
   The local page uses the real database.
2. **Bump the version** in `index.html`: `?v=N` appears on every `<script>` and `<link>`, so change all of them to `N+1`.
   Otherwise browsers keep the old files.
3. Commit and push to `main`. GitHub Pages updates in about 1–2 minutes.
   Tabs that were already open keep the old version until you press Ctrl+F5.

Save text files as UTF-8 **without** BOM: the dictionaries contain Cyrillic and Hebrew.

### Database changes

- Never edit an old `supabase_vN.sql`. Write a new file `supabase_v(N+1).sql` with a one-line summary on top.
- Run it once: Supabase dashboard → SQL Editor → New query → paste → Run.
- Exceptions raised by SQL functions reach the user as messages, so write them in plain English and
  add their translations to both dictionaries.

## Translations

- `h(tag, props, ...children)` in `app.js` builds elements, and **string children are translated automatically** with `t()`,
  and so are the `placeholder` and `title` props. Text that must not be translated (user content, language names)
  is set with `textContent`.
- Every new English string needs a key in `i18n.js` (Russian) and in `i18n_he.js` (Hebrew).
  A missing key simply shows the English text.
- Strings with values use placeholders: `t('{n} left', { n: 3 })`. Plurals use `plural(n, 'review')`.
- The language is stored in `localStorage.lang` (`en`, `ru` or `he`). Hebrew sets `dir="rtl"`, so the CSS uses
  logical properties (`margin-inline-start`, `inset-inline-end`) instead of left and right.

## Word hints (the "AI")

The site suggests the next word as pale "ghost" text. Tab or → (← in Hebrew) accepts it.

- **Models:** `model/<lang>.json` has these fields:
  - `w`: words, most frequent first;
  - `s`: words that often start a line;
  - `n[i]`: likely words after `w[i]` (bigrams);
  - `t["i,j"]`: likely words after the pair `w[i] w[j]` (trigrams).
- **Files:**
  - `en.json`: English, bigrams. It is the default and the favourite, so do not replace it.
  - `en3.json`: English with trigrams (the "2 previous words" option).
  - `ru.json`, `he.json`: with trigrams. `ru1.json`, `he1.json`: the same without trigrams (smaller).
- **Bouts-rimés trainer** (`burimeForm`):
  - It counts syllables (Hebrew: words) per line and blocks extra ones.
  - Under each line it shows 3 hint buttons.
  - The user chooses "1 previous word" or "2 previous words" (`localStorage['hint-depth-<lang>']`).
- **All other text fields** (`aiUpdate`, near the end of `app.js`):
  - They always use the small model (1 previous word), and the hint shows as soon as the field gets the cursor.
  - The language is guessed from the typed text.
  - Against loops, the last 10 words are not offered again, and a new word is picked at random from the top 3.
  - Fields inside `.burime-form` or `[data-nohint]` are skipped, as are password, email and number fields.
- **Loading:** models load only when someone types, once per visit.
- **Rebuilding a model:**
  - `tools/fetch_corpus.py` downloads Russian Wikisource poetry and English Project Gutenberg books.
    Gutenberg may fail in Python behind a TLS-intercepting proxy; then download with a browser or PowerShell.
  - `tools/fetch_hebrew.py` downloads Ben-Yehuda texts and Tehillim.
  - `tools/build_model.py` builds the JSON.
  - Then bump `?v=` in `hintModel()` in `app.js`.

## Quills (🪶)

- **How members earn them:**
  - +10 for a publication (up to 5 a day);
  - +5 for a review of 40+ characters on someone else's work (up to 10 a day);
  - +3 for new rhymes, +5 for a bouts-rimés version;
  - prizes: contest of the month +100, bouts-rimés of the week +100, commentator of the week +200.
- **What members spend them on:**
  - 30 for an announcement on the main page and in the header banner (24 h);
  - rewards for reviews ("bounties": the quills are frozen and paid automatically to the first reviewers);
  - gifts to other members.
- All of it is done by database triggers and functions. The client never changes balances itself.

## Mail robot

- New comments and gifts start the `Mail` workflow at once. The database calls the GitHub API with `pg_net`;
  the GitHub token is stored in Supabase Vault as `github_token` (`supabase_v11.sql`, `supabase_v13.sql`).
- A schedule every 6 hours is a safety net.
- `notify.py` reads the queues with the service key, sends the emails over Gmail SMTP and marks them as sent.
  Each member can switch the emails off in the profile.

## Secrets (names only; the values are in GitHub → Settings → Secrets)

| Secret | Used by | Note |
|---|---|---|
| `SUPABASE_SERVICE_KEY1` | `notify.yml` | Supabase service key. It must never appear in the front end or in the repo. |
| `SMTP_USER`, `PASS_V` | `notify.yml` | Gmail address and its app password. |
| `GEMINI_API_KEY`, `GEMINI_API_KEY2`, `GEMINI_API_KEY3` | `bots.yml` | Demo members' texts. |
| `BOT1_EMAIL` … `BOT3_PASSWORD` | `bots.yml` | Demo members' site accounts. |

The anon key in `app.js` is public by design. RLS policies protect the data.

## License

The code is under the MIT License (see `LICENSE.md`): anyone may use, change and share it if they keep the
copyright notice, that is, credit the author. The works that members publish on the site are not covered:
they belong to their authors.
