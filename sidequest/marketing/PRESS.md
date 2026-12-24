# Morning journalist requests (Qwoted)

Steve asked for this on 17 Dec 2026: each morning, find journalists on Qwoted asking for experts we can help with,
write a pitch from Steve, and put it in the admin panel for him to decide. **Nothing is ever sent to a journalist
unless Steve ticks "Send" and presses OKAY in the "📰 Journalist requests" box.**

## Where it runs

On **Steve's PC**, not the cloud computer. Qwoted needs Steve's own sign-in (saved by `qwoted_login.py` in
`~/.qwoted/` on his PC, never in git), and the cloud computer's network can't reach qwoted.com.

The skill lives in `.claude/skills/qwoted-seo-backlinks/` (MIT licence, by Distribb / Bomx).

## One-time setup (with Steve, on his PC)

1. Steve makes a free Qwoted account at qwoted.com and picks "I am a source / brand".
2. `pip install -r .claude/skills/qwoted-seo-backlinks/requirements.txt` and `playwright install chromium`.
3. `python .claude/skills/qwoted-seo-backlinks/qwoted_login.py`: a browser window opens and Steve signs in himself.
4. Set up his expert profile with `qwoted_profile.py --action create`, using only true facts Steve confirms:
   Steve, founder of The Cross Community Network CIC, Wigan; sites thecrossnetwork.co.uk and themagpyemap.co.uk.
5. Add the morning scheduled task on the PC (about 7:40, outside the busy 6–9am Pacific window).

## Each morning

1. **Send what Steve approved:** `node press.mjs approved` (in `sidequest/marketing`, with the usual Cloudflare env).
   For each one: write its `pitch` to a scratch file, then
   `python .claude/skills/qwoted-seo-backlinks/qwoted_pitch.py --source-request-id <qid> --pitch-text-file <file> --send`.
   Then run `node press.mjs sent <id>`, or `node press.mjs fail <id> "<short reason>"` if it didn't go.
2. **Search:** run `qwoted_search.py --query "<topic>" --max-hits 15` once per topic:
   heritage, local history, Wigan, North West, community interest company, charity, volunteering,
   drone, small business website, web design, branding, merchandise.
3. **Pick:** keep only requests where Steve or TCCN is a genuine fit and the deadline hasn't passed. Skip anything
   needing facts we don't have (no making up figures, customers or credentials).
4. **Write each pitch** in plain UK English, short (120–200 words), in Steve's voice, with only true facts from our
   sites, and one link to the most relevant page (a Magpye Map place or story, or a TCCN service page).
5. **Save** them to a scratch JSON file as
   `[{"qid": "<objectID>", "title": "...", "outlet": "<publication>", "deadline": "<ISO date>", "url": "https://app.qwoted.com/...", "pitch": "...", "site": "Magpye Map" or "TCCN", "why": "<one line on why it fits>"}]`
   and run `node press.mjs save <file>`. They appear in the admin panel and in "Needs you".
6. `node press.mjs prune` to tidy old ones.

## Never

- Never send a pitch Steve didn't tick, and never change his wording after he approved it.
- Never pitch from Steve's personal brand beyond the facts above, and never sign up for paid Qwoted plans.
- Never commit `~/.qwoted/` or any cookies.
