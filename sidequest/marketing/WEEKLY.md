# The weekly social posts: what happens every Sunday at 12am (UK time)

A scheduled task runs this every Sunday at 00:00. By the morning, the admin panel's **📣 Social posts** box holds the
new week (Sunday to Saturday): 28 posts waiting for approval. Nothing goes out until staff press **Approve this week**.
After approval the site posts each one on its own at its time (the `magpye-clock` worker calls `/api/social/tick`).

## Where posts may go
Only **Instagram @thecrosscommunitynetwork** (id `29599481219692744`) and the **Facebook Page The Cross Community
Network** (id `420313497842997`). These ids are fixed in the server code and never read from a post. Never
@omg_exploring, never any other Page, never a personal profile. See `publishing.md`.

## The steps

1. **Look back at last week.** For every post last week, read from Composio: Instagram likes, comments, saves, shares,
   reach and plays; Facebook reactions, comments, shares and reach. Also read the site visits each post sent
   (`?s=<post id>` on every link, counted at `/api/visits`) and new sign-ups that week. Write the findings to
   `weeks/<last week's start date>.md`: top 5 and bottom 5 posts, which times, kinds (Reel or picture post), topics and
   hashtag sets did best, and what to change.
2. **Plan the new week from what worked.** 28 posts: 4 a day at 07:45, 12:15, 17:15 and 19:45, at least 2 Reels a day.
   Do more of the topics, formats and times that got the most engagement and site visits; drop or rework the weakest.
   Every post ends with one clear action that drives people to the site and to join free (`themagpyemap.co.uk/#join`).
3. **Facts.** Take facts only from the site's own place and story text (`sidequest/map.html`, `/places`, `/stories`)
   and the sources listed in `sidequest/docs/POI-SOURCES.md`. Spread them across the whole map, not just Wigan.
   Never invent dates, names or family details. Don't repeat a place used in the last 4 weeks unless it was a top post.
4. **Staff photos and drone footage.** Use the items in the **📷 Your photos and drone footage** box (`smedia` docs)
   that haven't been used yet, matched to their place. Never crop or edit staff artwork or photos, only scale them
   down. Reels made from drone clips keep the footage as it is, with titles and captions on top.
5. **Make it.** Copy the newest `week-YYYY-MM-DD` folder to `week-<new Sunday>`, write `posts.js`, then run `build.js`
   (pictures at 4:5, Reels 9:16, **30 seconds to 1 minute** each: the December 2026 Reels ran 16 seconds, so give each Reel more scenes or longer ones), `upload.mjs` (change the file id prefix to this
   week's date, such as `fw1213`, so files never clash) and `queue.js`.
6. **Load it.** `node load-week.mjs week-<new Sunday>` with `USED=<smedia ids>` and a one-line `REPORT="…"` summary of
   step 1. The posts appear in the admin panel, not approved.
7. **Search check (SEO, AEO, GEO).** Check the live pages' titles, descriptions, structured data, sitemap and
   `robots.txt`, that the pages answer common questions plainly (for AI answers and search snippets), and that the
   places named in the posts have their own pages. Fix small problems in the code; list anything bigger in the
   weekly notes.
8. **Save.** Commit and push the week folder, the notes and any fixes, then deploy the site if anything changed.

## Rules
- Plain, warm, local words. No jokes about the town. Hashtags: #MagpyeMap plus up to 4 more.
- People's photos only with their marketing permission; first name credit only. No identifiable children without
  written parental permission. No car number plates or people's homes.
- If something fails, leave a 🔴 notice in the Social posts box and stop; never post anything that wasn't approved.
