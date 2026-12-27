# The weekly social posts: what happens every Sunday at 12am (UK time)

A scheduled task runs this every Sunday at 00:00. By the morning, the admin panel's **📣 Social posts** box holds the
new week (Sunday to Saturday): 28 posts waiting for approval. Nothing goes out until staff press **Approve this week**.
After approval the site posts each one on its own at its time (the `magpye-clock` worker calls `/api/social/tick`).

## Where posts may go
Only **Instagram @thecrosscommunitynetwork** (id `29599481219692744`) and the **Facebook Page The Cross Community
Network** (id `420313497842997`). Posts ticked "Also post to The Magpye Map Facebook page" (on by default for Magpye posts) also go to **The Magpye Map** Facebook Page (id `1195424350512418`). These ids are fixed in the server code and never read from a post. Never
@omg_exploring, never any other Page, never a personal profile. See `publishing.md`.

## The steps

1. **Look back at last week.** For every post last week, read from Composio: Instagram likes, comments, saves, shares,
   reach and plays; Facebook reactions, comments, shares and reach. Also read the site visits each post sent
   (`?s=<post id>` on every link, counted at `/api/visits`) and new sign-ups that week. Write the findings to
   `weeks/<last week's start date>.md`: top 5 and bottom 5 posts, which times, kinds (Reel or picture post), topics and
   hashtag sets did best, and what to change. Also read the comments people left and note what they said.
   Then write `week-<new Sunday>/perf.json` for the admin panel's **📊 How it's going** (step 6 loads it):
   `{ "reels": {n, eng, reach, visits}, "photos": {n, eng, reach, visits}, "signups": n, "visits": n,
   "top": [{title, kind, eng, link}] (5), "low": [{title, kind, eng, link}] (3), "words": [key words and topics that
   worked], "tags": [hashtags that worked], "feedback": [short, anonymous summaries of comments, no names],
   "change": [3 plain things we'll do differently] }`. `eng` = likes + comments + shares + saves (+ YouTube likes).
   Include YouTube Shorts views and likes in the Reels figures once YouTube is connected.
2. **Plan the new week from what worked.** 28 posts: 4 a day at 07:45, 12:15, 17:15 and 19:45, at least 2 Reels a day.
   **From 14 Dec 2026 (Steve): 2 posts a day only, one at 12:15 (midday) and one at 19:45 (evening)**, alternating
   old style and new style: 12:15 old-style Reel or picture post, 19:45 🎬 AI story video. Steve is watching which does
   better; let step 1's numbers decide the mix. Posts already approved now run to Fri 1 Jan 2027 (20–26 Dec are the
   moved picture posts; 27 Dec–1 Jan the moved Reels and story videos), so **Sun 20 Dec: make nothing new**, only the
   review and report. **Sun 27 Dec: make Sat 2 Jan's 19:45 story video only** (12:15 on 2–8 Jan is already taken by 7 picture posts moved there when the Christmas folklore videos took 19:45 on 20–26 Dec). **Sun 3 Jan: make only 19:45 videos for 3–8 Jan**, then the normal two a day. From Sun 3 Jan:
   7 old-style posts (12:15) + 7 story videos (19:45) a week. Ignore "28 posts, 4 a day" above.
   **Mix in the 🎞 cinematic history reel style** (`cinematic/README.md`, Steve's request 23 Dec 2026, "we like a mix
   up"): from Sun 3 Jan make about 3 of the 7 evening videos cinematic reels and the rest narrated story videos. Report
   which style does better in step 1.
   **AI story videos:** copy `week-2026-12-13/stories/` (stories.json, build.mjs, upload.mjs). 14 places not used in
   the last two weeks, 5–6 scenes each, every line from the place's page (legends said as legends). AI pictures:
   `gen2.py` (SD-Turbo, 2 per scene, ~30 s each on this machine), pick the better of each pair in `picks.json`, then
   `build.mjs` (voices rotate through `../story/voices.json`; captions name the AI narrator and say "AI content",
   never a made-up real researcher), `upload.mjs` (new file id prefix), `load-week.mjs week-<date>/stories`.
   Do more of the topics, formats and times that got the most engagement and site visits; drop or rework the weakest.
   Every post ends with one clear action that drives people to the site and to join free (`themagpyemap.co.uk/#join`).
3. **Facts.** Take facts only from the site's own place and story text (`sidequest/map.html`, `/places`, `/stories`)
   and the sources listed in `sidequest/docs/POI-SOURCES.md`. Spread them across the whole map, not just Wigan.
   Never invent dates, names or family details. Don't repeat a place used in the last 4 weeks unless it was a top post.
4. **Members' live photos.** Run `node member-photos.mjs > member-photos.json`. It lists only approved photos whose
   member ticked the social media permission (never under-16s). Use them in picture posts and as scenes in Reels,
   credited "📸 <first name>" in the caption, and link to that place's page. Never more than one photo per member per
   week, never crop them (fit them whole), and pair them with facts from the site about that place.
5. **Staff photos and drone footage.** Use the items in the **📷 Your photos and drone footage** box (`smedia` docs)
   that haven't been used yet, matched to their place. Never crop or edit staff artwork or photos, only scale them
   down. Reels made from drone clips keep the footage as it is, with titles and captions on top.
5b. **Starred taglines.** Run `node remix.mjs picked`. These are the Tagline remix versions staff starred
   "⭐ Use next week" in the admin panel. Build each one into the new week (as the opening line of a post or Reel,
   with its feeling and picture idea, matched to a real place and the site's facts). Spread them across the week,
   and put the strongest at the best-performing times. After loading the week, run
   `node remix.mjs used <new Sunday> <id,id,...>` so they aren't used twice.
6. **Make it.** Copy the newest `week-YYYY-MM-DD` folder to `week-<new Sunday>`, write `posts.js`, then run `build.js`
   (pictures at 4:5, Reels 9:16, **30 seconds to 1 minute** each: the December 2026 Reels ran 16 seconds, so give each Reel more scenes or longer ones), `upload.mjs` (change the file id prefix to this
   week's date, such as `fw1213`, so files never clash) and `queue.js`.
7. **Load it.** `node load-week.mjs week-<new Sunday>` with `USED=<smedia ids>`, `PERF=week-<new Sunday>/perf.json` and
   a one-line `REPORT="…"` summary of step 1. Reels also go to YouTube as Shorts once `SOC_YT` is set in
   `sidequest/server/web-api.js`; give each Reel in `queue.json` a `yt: {title, desc, tags}` (see `hashtags.md`). The posts appear in the admin panel, not approved.
7a. **Irregular posting times (Steve, 16 Dec 2026).** Never use the same clock times every day, and never times
   ending in :00 or :05 (looks like a bot). After loading the week (and any time posts are added), run
   `node shuffle-times.mjs plan <first day>` then `node shuffle-times.mjs apply <first day>`: it gives every post that
   hasn't gone out a different odd time each day (daytime 09:05–13:55, TCCN 15:40–18:25, evening 18:40–21:35),
   keeping each post's day and order. It only moves times; it never posts or approves anything.
   The 12:15 / 17:30 / 19:45 times written above are now just which band a post sits in, not the real time.

7d. **People who may be interested (LinkedIn, Steve 16 Dec 2026).** Run `node leads.mjs status`. If it says `off`,
   skip this step (no cost). If `on`: for each of the TOPICS in leads.mjs, run the Composio tool
   GETANYAPI_LINKEDIN_SEARCH_PROFILES_THIN (query = topic words, location = Wigan / Greater Manchester, one page,
   max_cost_usd "0.05", a fresh idempotency_key each time), stopping before the week's spend would pass $2.40.
   Write the people found as `[{name, headline, place, url, topic}]` to a scratchpad JSON (never in git), then
   `node leads.mjs save <file>`, `node leads.mjs spend <total usd>` and `node leads.mjs prune`. Never message,
   connect with or follow anyone: the list is only for Steve to look at in the admin panel.

7b. **TCCN daily video.** One video a day at 17:30 advertising The Cross Network's services (drone, media, heritage/Roots,
   websites with automation, custom apparel, design). Add the next 7 entries to `tccn-ads/ads.json` (wording only from the
   TCCN site pages; rotate services, favour the ones that did best), then run
   `PIPER=<piper> NODE_PATH=$(npm root -g) node tccn-ads/build.mjs t08 …`, `node tccn-ads/upload.mjs` and
   `node load-week.mjs week-<Sunday>/tccn`. Every post is marked TCCN in the admin panel, starts `[TCCN]` on Instagram,
   and carries a title, description, the TCCN web address, YouTube Shorts details and service hashtags; the same
   details are written into the video file. Hashtags are hand-picked popular ones (no free live-trend tool), so swap
   out any that bring no reach.
7c. **Flagged posts.** In the admin box Steve watches each post and ticks ✅ OK to post (it is approved and goes out at
   its time) or 🚩 Needs re-doing, then presses OKAY. The hourly job runs `node flagged.mjs list`, re-makes each flagged
   post (new pictures, wording, voice or music as his note asks; TCCN ones via `tccn-ads/`, Magpye story videos via that
   week's `stories/` scripts, uploaded under a new file id), then `node flagged.mjs done <id> fields.json` with the new
   `video`/`cover`/`images`/`ig`/`fb`. That puts it back in the box, unapproved, for Steve to check again.
   If the card has `pics` (🖼️ Add a real picture, Steve 25 Dec 2026), put those real pictures into the re-made post
   (in a video, as scenes in place of AI pictures, with `real` styling so they are not tinted, and never labelled AI;
   download them from the site; add any `credit` to the caption).
8. **Search check (SEO, AEO, GEO).** Check the live pages' titles, descriptions, structured data, sitemap and
   `robots.txt`, that the pages answer common questions plainly (for AI answers and search snippets), and that the
   places named in the posts have their own pages. Fix small problems in the code; list anything bigger in the
   weekly notes.
8b. **Daily limits.** After loading and shuffling new posts, run `node daily-cap.mjs plan`, then `node daily-cap.mjs apply`
   (see the rule below). It never deletes a post: it only unticks the extra Facebook page or YouTube channel.
9. **Save.** Commit and push the week folder, the notes and any fixes, then deploy the site if anything changed.

## Rules
- **Daily limits (Steve, 27 Dec 2026, unless he says otherwise):** each Facebook page (TCCN and The Magpye Map) and each
  YouTube channel (OMG Exploring and The CIC Insider) gets no more than 3 posts a day: one morning, one midday, one
  evening. LinkedIn gets TCCN business adverts only. Plan new posts inside these limits; `daily-cap.mjs` trims any extra.
- Plain, warm, local words. No jokes about the town. Hashtags: #MagpyeMap plus up to 4 more, from a set in
  `hashtags.md` (keep that file up to date with what step 1 shows works).
- Push engagement: every post ends with one call to action from `hashtags.md`, mixing "join, it's FREE", "add your
  own story or old photo" and a question people can answer in the comments.
- People's photos only with their marketing permission; first name credit only. No identifiable children without
  written parental permission. No car number plates or people's homes.
- If something fails, leave a 🔴 notice in the Social posts box and stop; never post anything that wasn't approved.
