# The Magpye Map: design drift report (31 Dec 2026)

Made with Google's Elephant-Goldfish Model (EGM) `egm-drift-report` skill, classic format.
This is a read-only check: no code or document was changed, nothing was deployed, committed or posted.

- **Code checked:** the working tree at commit `b57f7a1` (31 Dec 2026).
- **Documents checked:** the four chosen for this run (headings below).
- **How:** each document was read in full. Code was found with `graphify query` and `graphify explain` first, then
  the exact lines were read. The graph has no entries for `fetch.mjs`, `import.mjs`, `themes.mjs` or the
  `omg-daily` scripts, so those were read directly. `sidequest/map.html` was searched by exact names only.
- **Not checked:** the live database (for example how many local places exist, or whether staff have set story
  locations), whether this session can reach OpenStreetMap's Overpass service, and steps people do by hand
  (writing stories, picking pictures).
- Only differences are listed. Each one gives what the document says, where the code differs, how much it matters
  and one proposed action. Nothing here has been fixed; a person decides.

## Summary

| Document | High | Medium | Low |
|---|---|---|---|
| `sidequest/marketing/find-places/README.md` | 0 | 5 | 5 |
| `sidequest/docs/PDF-IMPORT.md` | 1 | 3 | 4 |
| `sidequest/docs/AI-SUBMISSIONS.md` | 0 | 2 | 6 |
| `sidequest/marketing/omg-daily/README.md` | 0 | 0 | 4 |
| **Total** | **1** | **10** | **19** |

Two causes show up in more than one document:

- The approve step for the review box (`aiDecide`, `sidequest/server/web-api.js:1018-1026`) copies only the
  photo addresses into the map place, so photo credits and captions are lost (PDF-IMPORT High finding,
  AI-SUBMISSIONS Medium finding).
- The "This is an AI generated picture" note is drawn only on the full place card (`sidequest/map.html:2622`),
  not on the pin preview or in lists (find-places and PDF-IMPORT Medium findings).

## sidequest/marketing/find-places/README.md

*   **[Medium] Unexplained deviation**: Pushing the same date again does not re-run a failed download.
    *   Design: `sidequest/marketing/find-places/README.md:38`: "If a download fails …, push the same date again to retry."
    *   Code: `.github/workflows/find-places.yml:7-11` runs only on a push that changes `request.txt`, or when started by hand (`workflow_dispatch`). Writing the same date again leaves the file unchanged, so there is nothing to commit and the job never starts.
    *   Priority: the documented recovery step quietly does nothing, so a failed day stays missing until someone notices.
    *   Proposed action: Design correction (say to start the workflow by hand, or to change the file, for example by adding the day's theme after the date).

*   **[Medium] Unexplained deviation**: The importer cannot make up a short day, so "at least 500 a day" is often missed.
    *   Design: `README.md:3`: "at least 500 new places a day for two weeks".
    *   Code: `import.mjs:15` sets `MIN = 500`, but `import.mjs:119-123` only tops up a short day with unnamed places, and `import.mjs:105` lets only wartime defences be unnamed. Days on the other themes have nothing to top up with. In the second week the themes repeat, so most candidates are already on the map: `raw/2026-12-28.done` records 460 added and `raw/2026-12-31.done` records 47.
    *   Priority: Steve's daily target is not met, and neither the README nor the import output warns him.
    *   Proposed action: Code change (for example, fill a short day from the other themes).

*   **[Medium] Unexplained deviation**: Some place text is copied word for word from OpenStreetMap.
    *   Design: `README.md:34`: "Facts only, from OpenStreetMap's own records, in our own words"; the copyright rule in `CLAUDE.md` ("Reword sources in our own words").
    *   Code: `themes.mjs:108-109` adds the place's OpenStreetMap `description` tag exactly as written ("Map notes: …", up to 220 characters).
    *   Priority: text written by OpenStreetMap contributors goes out as "our own words", against a stated hard rule.
    *   Proposed action: Code change (drop the description or reword it).

*   **[Medium] Unexplained deviation**: Defence pins include the archive's own location wording, but the card says all the wording is ours to give away.
    *   Design: `README.md:46-47`: "our wording is public domain"; the Defence of Britain rule in `CLAUDE.md`.
    *   Code: `dob.mjs:90` adds the archive record's Location field word for word ("Recorded as: …", up to 220 characters). `sidequest/map.html:2275` then tells readers "Our wording is free for anyone to reuse." under that text.
    *   Priority: the licence line on every defence pin covers text that belongs to the Council for British Archaeology, on the one layer Steve set special licence rules for.
    *   Proposed action: Code change (mark that part as quoted from the archive, or leave it out).

*   **[Medium] Unexplained deviation**: The AI picture is labelled only on the full place card.
    *   Design: `README.md:35`: "always labelled as AI on the card"; `CLAUDE.md`: "AI pictures … are always labelled as AI".
    *   Code: the label is added only at `sidequest/map.html:2622` (the full card). The pin preview (`map.html:2575`) and the lists (`map.html:2133`, `2171`, `2822`, `2834`) draw the same picture with `picFor` and no label.
    *   Priority: discovery pictures appear unlabelled in the first view a visitor sees, against a hard rule.
    *   Proposed action: Code change.

*   **[Low] Unexplained deviation**: The rules for unnamed places are wider than the README says.
    *   Design: `README.md:33`: "Named places only, except wartime defences (pillboxes, bunkers), which are named after the nearest town."
    *   Code: `import.mjs:105` also lets tank traps, trenches and other `frontline-place` kinds in without a name. `import.mjs:103` treats bare names such as "Pillbox" or "Ruins" as no name. `themes.mjs:89` and `:94` add "near <town>" to names that are only a type of thing (for example "Mound 1"). When no town is within 15 km (`import.mjs:57`), a defence gets a plain label such as "Wartime pillbox".
    *   Priority: naming only; nothing breaks.
    *   Proposed action: Design correction.

*   **[Low] Unexplained deviation**: The "already on the map" check misses story locations set by staff.
    *   Design: `README.md:32`: places near "archive story pins" are skipped.
    *   Code: `import.mjs:66`, `dob.mjs:127` and `subbrit.mjs:45` read story locations only from the story records (`arcp`, `arcq`). The map's story pins also use locations staff set separately (`arcloc/<slug>`, `sidequest/server/web-api.js:1587-1597`), which none of the importers read.
    *   Priority: could let a few duplicates in; how many staff-set locations exist was not checked.
    *   Proposed action: Code change.

*   **[Low] Unexplained deviation**: A partly failed download is saved and imported as if it were complete.
    *   Design: `README.md:20-24` and `:38` describe a day's download as either saved or failed.
    *   Code: `fetch.mjs:36` skips any area that keeps failing, and `fetch.mjs:47-48` still saves the file when up to half the areas failed (listed in `missed`). `import.mjs` never reads `missed`, and the `.done` marker stops that date being imported again.
    *   Priority: places in the failed areas are lost for that day without a warning.
    *   Proposed action: Design correction.

*   **[Low] Unexplained deviation**: Two working features are not in the README.
    *   Design: `README.md:17-27` ("How it runs") and `:35` (pictures).
    *   Code: `node import.mjs pics <folder>` uploads the pictures for each kind of place and saves the picture list (`import.mjs:4`, `:32-44`). `request.txt` may carry a theme after the date (`.github/workflows/find-places.yml:34-36`, `fetch.mjs:3` and `:10`).
    *   Priority: instructions are missing; nothing is broken.
    *   Proposed action: Design correction.

*   **[Low] Unexplained deviation**: The underground "UK" batch is described slightly wrongly.
    *   Design: `README.md:57`: "`sbuk-<date>` (UK, Ireland, Jersey)".
    *   Code: `subbrit.mjs:61` picks the batch from each entry's `abroad` flag in `subbrit-words.json`. The UK batch holds Northern Ireland counties, Jersey (8 places) and the Isle of Man (1 place). It has no Republic of Ireland places.
    *   Priority: wording only.
    *   Proposed action: Design correction.

## sidequest/docs/PDF-IMPORT.md

*   **[High] Unexplained deviation**: Photo credits are lost when Steve approves a place.
    *   Design: `sidequest/docs/PDF-IMPORT.md:27-29`: "a free, credited, open-licence photo … (`photo.credit` = author and licence)".
    *   Code: `sidequest/marketing/pdf-import.mjs:93` keeps the credit only in the waiting entry's photo caption. On approval, `sidequest/server/web-api.js:1022-1026` copies only the photo addresses (`img`, `more`) into the map place. The place has no credit field (`sidequest/map.html:5380` reads none), so the credit is never shown.
    *   Priority: Wikimedia Commons CC BY and CC BY-SA photos go live with no author or licence, which breaks their licence and the copyright rule.
    *   Proposed action: Code change.

*   **[Medium] Unexplained deviation**: Commons photos are likely to be too big, and are dropped with only a console line.
    *   Design: `PDF-IMPORT.md:27-29`: use the Commons photo when its page shows it is the place.
    *   Code: `commons.mjs:26-27` puts the largest files first, and `commons.mjs:32` saves the original full-size file. `pdf-import.mjs:88` skips any photo over 2 MB with only a console line, and the place is sent without a picture. No step makes a smaller copy. (Camera originals on Commons are often several megabytes; sizes were not measured here.)
    *   Priority: following the steps exactly can end with no photo, while the progress list still shows the place as done.
    *   Proposed action: Code change (make a smaller copy before sending).

*   **[Medium] Unexplained deviation**: Places without a UK location are dropped, but their ticks still show done.
    *   Design: `PDF-IMPORT.md:22-24`: "If you can't pin it confidently, still send it"; `:20`: a place is ticked done "once it has a location and a picture"; `:33`: submit "sends them all".
    *   Code: `pdf-import.mjs:81-82` skips any place with no text, or with no latitude and longitude inside 49 to 61 N and 9 W to 2 E, with only a console line. `pdf-import.mjs:104` then marks every listed place done. The document never says places must be in the UK.
    *   Priority: Steve sees every place ticked while some never reach the review box.
    *   Proposed action: Code change.

*   **[Medium] Unexplained deviation**: The AI picture label is missing outside the full card (same cause as the find-places finding).
    *   Design: `PDF-IMPORT.md:31`: "It is always shown as 'This is an AI generated picture - add your own'".
    *   Code: approved places carry `imgAi` (`web-api.js:1026`), but the label is drawn only at `sidequest/map.html:2622`. The pin preview (`map.html:2575`) and the lists (`map.html:2822` and the others named above) show the picture without it.
    *   Priority: this breaks the hard rule that AI pictures are always labelled.
    *   Proposed action: Code change.

*   **[Low] Unexplained deviation**: `list` also returns jobs that are already being worked on.
    *   Design: `PDF-IMPORT.md:12`: "lists waiting jobs".
    *   Code: `pdf-import.mjs:50` returns jobs marked `waiting` or `working`, so a job left at "working" is picked up again every hour. If a run stopped part-way through `submit`, the entries already written (`pdf-import.mjs:100`) are sent again, because the job is only marked done at the end (`pdf-import.mjs:105`).
    *   Priority: a crash can leave duplicate entries in the review box; staff can reject them.
    *   Proposed action: Design correction.

*   **[Low] Unexplained deviation**: Photos from this job skip the safety checks used for the same review box.
    *   Design: `PDF-IMPORT.md:6` sends places to the same review box as Muse; `AI-SUBMISSIONS.md:72` says photos there are checked and camera and GPS details are removed.
    *   Code: `pdf-import.mjs:86-92` stores the photo bytes unchanged. Only the web route runs `scanImage` and `stripJpegMeta` (`web-api.js:930-932`).
    *   Priority: the job's own downloads are lower risk than outside uploads, but camera details in Commons photos are kept.
    *   Proposed action: Code change.

*   **[Low] Unexplained deviation**: Approved places may not all appear on the map.
    *   Design: `PDF-IMPORT.md:6-7`: a place "goes on the map when Steve approves it".
    *   Code: `sidequest/map.html:5380` loads local places with `.limit(300)`, and `sidequest/site/web-db.js:28` cuts the list to that many, in no set order.
    *   Priority: this only matters past 300 local places; the current number was not checked.
    *   Proposed action: Code change.

*   **[Low] Unexplained deviation**: The documents disagree on whether this session can reach Overpass.
    *   Design: `PDF-IMPORT.md:21`: "OpenStreetMap's Overpass API (overpass-api.de, allowed)".
    *   Code: `.github/workflows/find-places.yml:1-3` and `sidequest/marketing/find-places/fetch.mjs:2` exist because the session "can't reach the Overpass service", which `find-places/README.md:21` also says.
    *   Priority: one of the two documents is out of date; the connection itself was not tested.
    *   Proposed action: Design correction.

## sidequest/docs/AI-SUBMISSIONS.md

*   **[Medium] Unexplained deviation**: Entries from other AI helpers are published as "Added by Muse".
    *   Design: `sidequest/docs/AI-SUBMISSIONS.md:84`: their entries are "credited 'AI helper: <name>'".
    *   Code: `sidequest/server/web-api.js:905` and `:941` store "AI helper: <name>" on the waiting entry. On approval, `web-api.js:1026` writes `by: 'Muse'` for every entry that is not from the PDF job, and `sidequest/map.html:3674` shows "Added by Muse".
    *   Priority: the map credits the wrong helper, against the facts-only rule.
    *   Proposed action: Code change.

*   **[Medium] Unexplained deviation**: Photo captions are dropped on approval (same cause as the PDF-IMPORT High finding).
    *   Design: `AI-SUBMISSIONS.md:37`: each photo has a `caption`; `:65`: "The place goes on the map with the summary, the full story … and the photos."
    *   Code: `web-api.js:932` and `:938` keep the caption on the waiting entry, and the review box shows it, but `web-api.js:1022-1026` copies only the photo addresses into the place.
    *   Priority: any credit or explanation Muse puts in a caption never reaches the map.
    *   Proposed action: Code change.

*   **[Low] Unexplained deviation**: The `source` field is listed as required but is never checked.
    *   Design: `AI-SUBMISSIONS.md:44`: "Required: `source` (must be `"muse"`)".
    *   Code: `web-api.js:916-917` checks only `title` and `body_markdown`. `source` is never read; the entry's source comes from the key used (`web-api.js:904-905`).
    *   Priority: harmless; Muse sends a field nobody checks.
    *   Proposed action: Design correction.

*   **[Low] Unexplained deviation**: Submissions can arrive before the Muse key is set.
    *   Design: `AI-SUBMISSIONS.md:22`: "Until the secret is set, every submission is refused."
    *   Code: `web-api.js:904-905` accepts a one-hour pass from an access code whether or not `MAGPYE_AI_KEY` is set.
    *   Priority: only the main admin can create passes, so the risk is small, but the sentence is no longer true.
    *   Proposed action: Design correction.

*   **[Low] Unexplained deviation**: The hourly limit is shared by Muse and every AI helper.
    *   Design: `AI-SUBMISSIONS.md:59`: "Too many this hour (limit 20 an hour)", in Muse's table.
    *   Code: `web-api.js:909` uses one counter (`ai:sub`) for Muse and all AI helpers together.
    *   Priority: a busy helper can use up Muse's hour; otherwise wording only.
    *   Proposed action: Design correction.

*   **[Low] Unexplained deviation**: Attempts from a blocked network are not logged.
    *   Design: `AI-SUBMISSIONS.md:67`: "Every attempt to send an entry, accepted or refused, is logged (`ailog`)".
    *   Code: `web-api.js:900` refuses a blocked network (after 30 failed attempts in an hour) before any `aiLog` call.
    *   Priority: staff cannot see what happened during a block; logging every blocked try could also flood the log, so changing the wording is the simpler fix.
    *   Proposed action: Design correction.

*   **[Low] Unexplained deviation**: A location outside the UK is quietly ignored.
    *   Design: `AI-SUBMISSIONS.md:45`: latitude and longitude are optional; nothing says they must be in the UK.
    *   Code: `web-api.js:921` drops coordinates outside 49 to 61 N and 9 W to 2 E and still answers 202. Approval needs a pin inside the same box (`web-api.js:1018`).
    *   Priority: there is no error and staff can set the pin, but Muse is never told.
    *   Proposed action: Design correction.

*   **[Low] Unexplained deviation**: The review box has a different name from the one the document uses.
    *   Design: `AI-SUBMISSIONS.md:4` and `:63`: "🤖 From Muse".
    *   Code: `sidequest/map.html:725` shows "🤖 From Muse and AI helpers" (the document's own line 84 already uses that name).
    *   Priority: wording only.
    *   Proposed action: Design correction.

## sidequest/marketing/omg-daily/README.md

*   **[Low] Unexplained deviation**: Nothing warns when a video goes out without its OMG Exploring copy.
    *   Design: `sidequest/marketing/omg-daily/README.md:33-34`: `omg-endcard.mjs` makes the OMG Exploring copies "for those due in the next 24 hours (the hourly job runs it too)".
    *   Code: `sidequest/marketing/omg-endcard.mjs:66` only makes copies for videos due between one hour ago and 24 hours ahead. If no copy exists when the post goes out, `sidequest/server/web-api.js:2769` turns YouTube off for that post without an error, so it never reaches the Failed box.
    *   Priority: OMG Exploring could miss a video without anyone noticing if the hourly job stops for a day.
    *   Proposed action: Code change.

*   **[Low] Missing implementation**: No step makes the contact sheets the README asks for.
    *   Design: `README.md:30`: "Look at contact sheets; choose picture 1 or 2 per scene".
    *   Code: `week-2026-12-20/stories/gen2.py:13-18` writes separate PNG files only. A search of the scripts in `sidequest/marketing` for "contact", "montage" and "tile=" found no contact-sheet maker (the only "contact" hits are business-contact code in `deals.mjs` and `leads/osm.py`).
    *   Priority: whoever runs it has to improvise this step; nothing breaks.
    *   Proposed action: Design correction.

*   **[Low] Unexplained deviation**: The README still says new story ids start at `x41`.
    *   Design: `README.md:27`: "ids `x41`…".
    *   Code: ids `x41` to `x75` are already used (`omg-daily/2026-12-24/stories.json` to `omg-daily/2027-01-01/stories.json`). `gen2.py:2` and `:14` skip pictures that already exist, so reusing an old id with an old picture folder would pick up the old story's pictures.
    *   Priority: wording; the risk only arises if an old picture folder is still there.
    *   Proposed action: Design correction (say "the next unused id").

*   **[Low] Unexplained deviation**: Festive "specials" are supported but not documented.
    *   Design: `README.md:24-35` (steps) covers daily place videos only.
    *   Code: `make.mjs:16-19`, `:65-70`, `:117`, `:120` and `:138` also handle greeting videos, their own batch label and account (`specials`, left out of the stock count), fixed times (`at`, `TIMES`), extra credit lines, per-story platform choices and `--render-only`. Greetings go to the TCCN Instagram and Facebook by default (`make.mjs:138`).
    *   Priority: instructions are missing for a feature that was already used (the 2026-12-25 batch).
    *   Proposed action: Design correction.
