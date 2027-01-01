# Web support reels (Instagram-style adverts)

Steve asked on 31 Dec 2026 for 50 short reels advertising TCCN web design and website care.

His choices:

- No prices, on screen or in the voice.
- "Just make them": each reel waits in the admin panel with **no platform ticked**, and Steve picks where it goes.
- Nothing goes public until he accepts it.

## What a reel is

- A real screen recording of our own website pages, shown inside a phone outline (story maker style `phone`).
- A hook, three short lines, then the end card "Message us for a quote".
- A free AI voice, labelled "AI voice" on screen and named in the caption.
- No people pretend to be customers, and there are no made-up reviews.
- Every line comes from thecrossnetwork.co.uk/web-design/ or /questions/, reworded.

## Files

- `ads.json`: the 50 scripts (hook, headline, three lines, which clip shows each line, voice number).
- `rec.cjs`: records the phone screen clips into `clips/`. Prices are hidden while recording. Serve the built sites first:

  ```
  (cd tccn/site/dist && python3 -m http.server 8781 --bind 127.0.0.1) &
  (cd sidequest/site/dist && python3 -m http.server 8782 --bind 127.0.0.1) &
  NODE_PATH=$(npm root -g) node rec.cjs [clip names]
  ```

- `build.mjs`: renders each reel into `reels/` and saves it for approval:
  - The video and cover go into R2 storage.
  - The post is saved as `spost/WebReels-<date>-<id>`, with `ok:false` and every platform off.
  - Options: `--no-upload` to only render, `--from YYYY-MM-DD` for the first placeholder date, or give ids (`u01 u07`) to make only those.

```
PIPER=<piper> NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... NODE_PATH=$(npm root -g) node build.mjs
```

`clips/` and `reels/` are video files, so they stay out of git.
