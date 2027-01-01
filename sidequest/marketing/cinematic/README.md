# 🎞 Cinematic history reels (third video style, added 23 Dec 2026)

Steve's examples ("History Unfolded" / "Untold UK History" style): one or a few moody, film-like pictures of a real
place, moving very slowly, a big carved-look title with a gold rule, one calm subtitle per scene, soft music, no
narrator. The story is told mostly in the **post caption**. Mix it in with the other two styles; don't replace them.

## Make one
1. Facts first: take them from a checked map story (`arcp/…` in the database, or `articles.json`). Never invent.
2. Pictures, best first: our own photos (Steve's drone shots), then free open-licence photos (`commons.mjs`), then AI
   pictures from `gen.py` (tall 512×896, two tries per scene; look at them and skip anything that looks wrong or grim,
   e.g. ropes that look like nooses). Enlarge to 1080×1920. Crop wide photos tall around the subject.
3. Write `<name>.json` like `blackpool.json`: `"style":"cinematic"`, `title`, `subtitle` (place or year), `ai:true`
   when any picture is AI (`aiText` "AI picture + real photo" if mixed), 2–4 scenes with one short line each, and an
   `endQ` question that invites comments.
4. Render: `cd ../story && NODE_PATH=$(npm root -g) node story.js ../cinematic/<name>.json ../cinematic/reels/<name>.mp4`

## The caption (this is where these reels win)
- Line 1: a hook ("Two princes vanished… and were never seen again 👑", "1894 vs today").
- Two short paragraphs of checked facts, with a date or a number.
- A question that gets comments ("Which shocked you most? 👇", "Would you have dared…?").
- Say which pictures are AI and credit real photos. Then "Explore more on The Magpye Map. It's FREE" and 3–5 hashtags.
- Formats that work: then vs now, a mystery or unsolved case, "the rise and fall of" a pub or building, a surprising
  fact about a famous place, a hidden detail people walk past.

## Samples
`reels/blackpool.mp4` (AI 1894 scene + Steve's drone photo) and `reels/pendle.mp4` (3 AI scenes). Not scheduled:
Steve chooses whether they go in the queue.
