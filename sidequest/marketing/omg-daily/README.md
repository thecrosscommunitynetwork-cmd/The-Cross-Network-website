# OMG Exploring: daily place videos, kept in stock

Steve's requests (23 Dec 2026):
- Short videos about places on the Magpye Map: "Did you know? In (place) there's a (thing)… it's believed to have a dark past because…
  Find more on The Magpye Map dot co dot uk." Different places each time, with a title and tags, marked as made using AI.
- They go to his YouTube channel **OMG Exploring** (animated story videos only, never text posts), and every one ends with
  "OMG Exploring is affiliated with The Magpye Map" (omg-endcard.mjs adds that). They also go to The Magpye Map's Facebook page and to TikTok drafts.
- **Keep a stock of about 12 ready-made videos**, so nothing depends on him working daily. **3 post a day**; he may say "go to 4"
  (then set `perDay` to 4 in config.json). Long term this should run itself without him.
- **He approves in batches**: nothing posts until he presses "Approve all the rest" on a batch in the admin panel's Social posts box.
  Each batch shares one label (`OMG-<date>`), so one tap approves it. Never approve or post anything yourself.

## Rules
- **Facts only.** Every line comes from the place's checked text on the map (`sidequest/lore.json`: `h` history, `f` folklore) and its
  address. Legends are said as legends ("Legend says…", "It's said…"). Never add dates, places or claims the text doesn't have.
- **AI is always labelled.** Pictures are AI (SD-Turbo, free, made on this machine), narrators are AI voices; the video shows "AI content"
  and every caption says so. Pictures never show real identifiable people (use "from behind", "far away", "no faces").
- **No private homes** (farmhouses, cottages, houses people live in). Pick places people can visit.
- **Nothing grim for its own sake**: skip legends about the deaths of babies or children.
- Mix areas in each batch (Wigan, Lancashire, Cheshire, Merseyside, further afield), never repeat a place (stock.mjs lists unused ones),
  and use a different narrator (voices 1–12 in `../story/voices.json`) for each video in a row.
- Read numbers aloud in `say` (e.g. "sixteen twenty-eight").

## Steps (from `sidequest/marketing`, env NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=…)
1. `node omg-daily/stock.mjs --places`: says how many to make (stock target minus videos still to come) and lists unused places with
   enough checked text, folklore first, with page and address. If it says 0, stop.
2. Write `omg-daily/<today>/stories.json` with that many stories (copy the shape of `omg-daily/2026-12-24/stories.json`): ids `x41`…,
   `page` = the place page, 5 scenes each, hook "Did you know?", a question in `endQ`, `tags` one of hist/folk/anc/her.
3. Pictures: `HF_HUB_OFFLINE=1 <venv>/bin/python week-2026-12-20/stories/gen2.py omg-daily/<today>/stories.json <scratchpad folder>`
   (about 35 seconds a picture, 2 per scene). Look at contact sheets; choose picture 1 or 2 per scene in `omg-daily/<today>/picks.json`.
4. `AIDIR=<scratchpad folder> PIPER=<venv>/bin/piper NODE_PATH=$(npm root -g) node omg-daily/make.mjs <today>`: renders, squeezes to 720p
   (about 4 MB), stores them on the site and schedules them on the next free days, `perDay` a day at varied odd-minute times, waiting for approval.
5. Look at a few frames of the finished videos. `node omg-endcard.mjs` makes the OMG Exploring copies for those due in the next 24 hours
   (the hourly job runs it too).
6. Tell Steve a new batch is waiting, with the places and the days they cover.

`node omg-daily/stock.mjs` also warns when none of the stock is approved, so Steve can be reminded.
