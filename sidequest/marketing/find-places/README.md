# Daily discoveries (Steve, 23 Dec 2026)

Steve asked for at least 500 new places a day for two weeks (24 Dec 2026 to 6 Jan 2027), not already on the map,
each with short facts, a location and a realistic AI picture, all left **waiting for his check**.
He spot-checks a random sample in the admin panel (Review, "Discoveries waiting for your check") and approves a day at a time.

| Day | Theme | `theme` |
|---|---|---|
| Monday | Dark stories | dark |
| Tuesday | Mysteries & quirky history | mystery |
| Wednesday | Ancient Britain | ancient |
| Thursday | Folklore | folk |
| Friday | Forgotten front lines | front |
| Saturday | Forgotten heritage | forgot |
| Sunday | Extra finds across all six | mix |

## How it runs

1. **Request (daily scheduled task):** write the UK date into `request.txt` (for example `2026-12-24`), commit and push.
   GitHub (`.github/workflows/find-places.yml`) downloads that day's candidates from OpenStreetMap (free) and saves
   `raw/<date>.json.gz` back to the branch. This happens on GitHub because this session can't reach the OpenStreetMap service.
2. **Import (hourly job):** pull the branch. For each `raw/<date>.json.gz` that has no `raw/<date>.done` yet, run
   `node import.mjs raw/<date>.json.gz --dry` first, read the sample, then `node import.mjs raw/<date>.json.gz`,
   then create `raw/<date>.done` holding the line it printed, and commit both.
   Never run the import twice for one date (a second run would add a different set).

Env for both: `NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=proxy-injected CLOUDFLARE_ACCOUNT_ID=ca77e72e43963c0724e3c308d48ea97b`.

## Rules the importer keeps

- UK only. The Republic of Ireland is left out.
- Skips anything within 75 m of a place already on the map, or with the same name within 2 km (built-in places, local places, archive story pins, earlier discoveries).
- Named places only, except wartime defences (pillboxes, bunkers), which are named after the nearest town.
- Facts only, from OpenStreetMap's own records, in our own words, credited and linked to OpenStreetMap on each place card.
- One AI picture per kind of place (`pics/`, made free with sd-turbo), always labelled as AI on the card. Real photos can be added later.
- Up to 800 a day, spread across the country. Nothing is approved or published by these scripts.

If a download fails (the free OpenStreetMap service is sometimes busy), pushing the same date again does nothing, because the file hasn't changed and GitHub only starts on a change. Instead start the download by hand: `gh api -X POST repos/thecrosscommunitynetwork-cmd/The-Cross-Network-website/actions/workflows/find-places.yml/dispatches -f ref=claude/cmax-slam-repo-2bf27h` (it reads the date already in `request.txt`), or change the file (for example add the day's theme after the date).

## Old villages (Steve, 28 Dec 2026)
A hand-picked set of lesser-known old villages is a separate layer (`cat: 'village'`, kinds `old-village` and `lost-village`), saved as the named batch `villages-<date>` so it is approved on its own. Facts are reworded from each village's Wikipedia page and linked on the card (Wikipedia, CC BY-SA). To add more: check the place is new with /api/places.txt, write 2-3 checked facts in our own words, and save it waiting (`st: 'pending'`) under a new `villages-<date>` batch.

## WW1 & WW2 defences (Steve, 30 Dec 2026)
`node dob.mjs <doc.kml> <towns.json.gz> [--dry]` turns the Defence of Britain Archive's Google Earth file
(© Council for British Archaeology, via the Archaeology Data Service, doi:10.5284/1000327) into discoveries in the free
"WW1 & WW2 defences" layer (cat `dob`). Steve's rules (see CLAUDE.md): the layer is never locked or sold, every pin
credits the CBA and ADS, our wording is public domain, and eDoB Online is linked for photos, never copied.
- Removed or filled-in defences say "There was once a … here", as Steve asked.
- Skipped: anything that looks like a private home or garden, and anything within 75 m of a pin we already have.
- One batch per area (`dobe-`, `dobsw-`, `dobn-`, `dobw-`, `dobs-`, `dobcy-`, `dobnw-`, `dobln-`, `dobni-` + date), so Steve can approve an area at a time.

## Underground places (Steve, 30 Dec 2026)
`node subbrit.mjs [--dry]` loads Subterranea Britannica's 340 "places to visit" into the "Underground places" layer
(cat `under`). `subbrit-words.json` holds our own 1-3 sentence write-up of each place (written from the facts, never
copied), with its name, county or country and position. Each pin credits Subterranea Britannica and links to its page.
- Skipped as already on the map: within 15 m, or within 150 m and sharing a telling word in the name (or both a Cold War bunker).
- Two batches: `sbuk-<date>` (UK, Ireland, Jersey) and `sbabroad-<date>` (the rest of Europe and Gibraltar).
