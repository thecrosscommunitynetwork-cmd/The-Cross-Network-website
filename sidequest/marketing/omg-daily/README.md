# OMG Exploring: 3 place videos a day

Steve's request (23 Dec 2026): every day, pick 3 places from the Magpye Map and make a short video about each:
"Did you know? In (place) there's a (thing)… it's believed to have a dark past because… Find more on The Magpye Map dot co dot uk."
They go to his YouTube channel **OMG Exploring** (animated story videos only, never text posts), and every one ends with
"OMG Exploring is affiliated with The Magpye Map". They also go to The Magpye Map's Facebook page and to TikTok drafts.
**Nothing posts until Steve approves it** in the admin panel (Social posts box).

## Rules
- **Facts only.** Every line comes from the place's page on the map (`site/dist/lore.json` keys `h` history and `f` folklore,
  plus the place page's address). Legends are said as legends ("Legend says…", "It's said…"). Never add dates or claims the page doesn't have.
- **AI is always labelled.** The pictures are AI (SD-Turbo, free, made on this machine) and the voices are AI narrators. The captions say so.
- **No private homes.** Skip farmhouses, cottages and other residential places, even if they have a good legend. Pick places people can visit.
- **3 different places a day**, from different areas (for example one Wigan, one Lancashire or Cheshire, one further afield), and
  not used before (check the `page` values in `omg-daily/*/stories.json` and `week-*/**/stories.json`).
- A different narrator each video (voices 1–12 in `../story/voices.json`).
- Read numbers aloud in `say` (e.g. "sixteen twenty-eight").

## Steps (from `sidequest/marketing`)
1. Write `omg-daily/<YYYY-MM-DD>/stories.json` (copy the shape of `omg-daily/2026-12-23/stories.json`): ids `x31`, `x32`, `x33`
   (any `x` + number), 5 scenes each, hook "Did you know?", a question in `endQ`.
2. Pictures: `HF_HUB_OFFLINE=1 <venv>/bin/python week-2026-12-20/stories/gen2.py omg-daily/<day>/stories.json <pictures folder>`
   (about 40 seconds a picture, 2 per scene). Look at them; put a better second picture in `omg-daily/<day>/picks.json` if needed.
3. `AIDIR=<pictures folder> PIPER=<piper> NODE_PATH=$(npm root -g) NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… node omg-daily/make.mjs <day>`
   (`TIMES=18:17,20:29,21:43` sets odd-minute UK times; Steve likes times that don't look automated).
4. `node omg-endcard.mjs` makes the OMG Exploring copy with the ending card (the hourly job also runs it).
5. Tell Steve they are waiting for approval.
