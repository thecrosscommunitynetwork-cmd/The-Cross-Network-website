# Drift report: TCCN website, iPhone app and "The sites" (31 Dec 2026)

Made with the Elephant-Goldfish Model `egm-drift-report` skill, classic format. This is a read-only review. No
code, documents or settings were changed, nothing was deployed, committed or posted.

## How this was checked

- **Documents audited (3):**
  1. `tccn/README.md`, checked against `tccn/site/*.mjs`, `tccn/site/*.js`, `tccn/content/`, and the Magpye Map
     server code it relies on (`sidequest/server/web-api.js`, `sidequest/map.html`).
  2. The iPhone app README. There is **no `apps/` folder** in this repository. The iPhone app lives in
     `sidequest/app-shell/`, so its `README.md` was audited instead, checked against its config, the Xcode project and
     `.github/workflows/ios-app.yml`.
  3. The "The sites" section of `CLAUDE.md` (lines 38 to 41, plus the rule on line 35 that relies on it).
- **Knowledge graph:** `graphify query` and `graphify explain` were run first, as the project rule says. The graph
  holds only 15 source files. It covers `sidequest/server/web-api.js`, `sidequest/site/check.mjs` and
  `sidequest/tests/web.mjs`, but nothing in `tccn/` or `sidequest/app-shell/`. Those folders were read directly,
  with searches for exact names. `sidequest/map.html` (about 1 MB) was searched by name, never read whole.
- **One read-only command was run:** `node tccn/site/check.mjs`, against the local build already on disk. It
  printed `535 passed, 0 failed` and changed no files.
- Each difference below cites the document line and the code evidence. Only differences are listed: anything not
  mentioned matched the code.
- **Totals: 13 differences: 2 High, 5 Medium, 6 Low.**

## tccn/README.md

*   **[High] Unexplained deviation**: The README says the site has no backend and names only three Magpye Map
    addresses it uses (status, statistics, suggestions). The site depends on six more, and several of them collect
    personal details.
    *   Design: `tccn/README.md:46` "The site has no backend of its own. On every page it reads
        `/api/tccn/status`". Lines 63 and 68 add `POST /api/hit` and `POST /api/tccn/suggest`. No other addresses
        are named.
    *   Code: `tccn/site/app.js:12` sets the API base to the Magpye Map. Other calls: the footer newsletter form
        (`app.js:22`, `/api/list/join`). The join pop-up sends first name, surname, email, an over-16 tick and a
        marketing choice (`app.js:202`, `app.js:208` join, `app.js:216` verify code). Network sign-in
        (`app.js:245`, `app.js:253`). The network switch list (`app.js:276`). Published customer reviews
        (`app.js:289`). The "What do you need?" enquiry page (`tccn/site/start.js:38`, `/api/tccn/lead`). On the
        server: `sidequest/server/web-api.js:2939`, `:2945-2950`, `:2952`, `:2968-2969`. Enquiries send a thank-you
        email and optional follow-ups on day 2 and day 7 (`web-api.js:2142`). Calls are only accepted from the
        addresses in `TCCN_ORIGIN` (`web-api.js:1198`).
    *   Priority: Someone who trusts this README as the full list of what the site relies on could change the
        Magpye Map API, its allowed addresses or the site's security header, and silently break the enquiry page
        and member joining, which are the site's main ways in.
    *   Proposed action: Design correction

*   **[Medium] Unexplained deviation**: `content/faqs.json` is not where every service page gets its questions.
    The Courses and Community questions are written into the build script. Roots and the local Wigan pages keep
    theirs in their own page files.
    *   Design: `tccn/README.md:8` "`content/faqs.json`: questions and answers per service. The Q&A page and every
        service page use them."
    *   Code: `faqs.json` has only five groups: `design-print`, `drone-services`, `media`, `vcfse`, `web-design`.
        `tccn/site/build.mjs:60-71` sets `FAQ.courses` and `FAQ.events` in code, so a `courses` or `events` group
        added to `faqs.json` would be quietly replaced. Roots questions: `tccn/site/pages-roots.mjs:6`
        (`ROOTS_FAQ`). The five local pages: `tccn/site/pages-local.mjs:27`, `:48`, `:69` and two more. This has been
        the case since the first rebuild commit (`0fe5106`, 7 Dec 2026).
    *   Priority: Someone editing `faqs.json` to change the Courses or Community questions would see no change on
        the site, or would have their edit overwritten.
    *   Proposed action: Design correction

*   **[Medium] Intentional deviation**: The "Going live (later)" section still reads as if the site is not live,
    and the only live deploy instruction sits in that "later" list.
    *   Design: `tccn/README.md:35` heading "Going live (later)". Step 2 (line 38) gives the live deploy settings and
        step 3 (line 39) says the domain still has to move. The main deploy instruction (lines 25 to 33) is for the
        test address only.
    *   Code: `tccn/site/deploy.mjs:15-16` still defaults to the preview (`wigan-side-quest`, `tccn-preview`). No
        script or workflow in the repository runs the live deploy (searched `.github/workflows/`, `*.mjs`, `*.sh`,
        `*.json` and `*.md` for `PAGES_PROJECT=thecrossnetwork` and `tccn/site/deploy`).
    *   Record: `PROJECTS.md:18` "New TCCN website live at thecrossnetwork.co.uk." `PROJECTS.md:49` also shows the
        domain's DNS is already handled through Cloudflare.
    *   Priority: A reader cannot tell from the README how the live site is updated today, and could think the
        domain still needs moving.
    *   Proposed action: Design correction

*   **[Medium] Unexplained deviation**: The statistics endpoint keeps a scrambled (hashed) copy of each visitor's IP
    address, and never deletes it. The README says no IP addresses are kept.
    *   Design: `tccn/README.md:64-65` "Only totals are kept ... No cookies, no IP addresses and no identifiers."
    *   Code: `sidequest/server/web-api.js:2070-2071` (`anHit`) stores the key `anip:` plus a SHA-256 hash of the
        visitor's IP address, with no secret added, in the `rate_limits` table to limit requests. `limit()`
        (`web-api.js:131-134`) never removes rows. The only clean-up of statistics (`web-api.js:2103`) deletes keys
        from `an:` to `an;`, and `anip:` falls outside that range. An unsalted hash of an IPv4 address can be undone
        by trying all of the roughly 4.3 billion addresses. The public privacy page (`tccn/content/legal/privacy.html`)
        says IP addresses are used "for security only. It is not kept for statistics", which covers rate limiting.
        The README does not.
    *   Priority: The README's absolute privacy promise is wider than what the code does, and the hashed address is
        kept with no end date.
    *   Proposed action: Code change (add a secret that changes often to the hash and let old rows expire, so the
        promise holds)

*   **[Low] Unexplained deviation**: The README says the check script runs about 300 checks. It now runs 535.
    *   Design: `tccn/README.md:21` "`node tccn/site/check.mjs` # ~300 checks".
    *   Code: running `node tccn/site/check.mjs` printed `535 passed, 0 failed` (against the local `_worker.js`,
        packed on 27 Dec, 31 minutes before the last TCCN source commit `4bb8b79`). The first rebuild commit
        `0fe5106` said "297 checks", which is where the old figure came from.
    *   Priority: Only the number is out of date. The order of the commands is right.
    *   Proposed action: Design correction

*   **[Low] Unexplained deviation**: Old statistics are only deleted when a staff member opens Insights, not on a
    timer.
    *   Design: `tccn/README.md:66` "Totals older than 400 days are deleted."
    *   Code: deletion happens only inside `insights()` (`sidequest/server/web-api.js:2103`), which runs on a staff
        `GET /api/insights`. The background sweep `insightsSweep()` (`web-api.js:2284-2292`) sends funding reminders
        and the weekly digest but deletes nothing.
    *   Priority: The data is totals, not personal details, but the deletion promise depends on someone opening the
        page.
    *   Proposed action: Code change (move the 400-day delete into the sweep that already runs)

*   **[Low] Unexplained deviation**: Images are not "only" scaled down. They are also turned the right way up and
    saved again as compressed WebP files.
    *   Design: `tccn/README.md:14` "Images are only scaled down and have their metadata (including any GPS
        location) removed. They are never cropped."
    *   Code: `tccn/site/build.mjs:51` runs `convert` with `-auto-orient -strip -resize NxN>` and saves WebP at
        quality 72 for photos or 88 for logos. Not cropping and removing metadata both match.
    *   Priority: The wording is incomplete, but nothing breaks.
    *   Proposed action: Design correction

*   **[Low] Unexplained deviation**: The folder list leaves out files the build and the checks need.
    *   Design: `tccn/README.md:5-12`. Line 12 lists `site/` as `build.mjs`, `lib.mjs`, `pages-*.mjs`, `style.css`,
        `app.js`, checks and deploy. Line 11 calls `assets/portfolio/` "the tote bags".
    *   Code: `build.mjs:100-106` also ships `money.css`, `money.js` and `start.js` (the enquiry page). Also missing:
        `serve.mjs`, and the generated `site/_worker.js` (ignored by git, `tccn/site/.gitignore:1`), which both
        `check.mjs:9` and `serve.mjs:6` load. The `tccn/marketing/` folder (flyers, Linda) is not listed.
        `assets/portfolio/` also holds `polished-to-perfection.jpg` and `polo-my-daddy-my-hero.jpg`, which are not
        tote bags.
    *   Priority: The list is incomplete but nothing is wrong enough to mislead a build.
    *   Proposed action: Design correction

## sidequest/app-shell/README.md

*   **[Low] Unexplained deviation**: The app includes location and share add-ons that the README does not mention
    and the website never uses.
    *   Design: `sidequest/app-shell/README.md:3-11` describes the app as a shell that opens the website, and lists
        its settings, iPhone project, offline page and build. No add-ons are named.
    *   Code: `sidequest/app-shell/package.json:10` (`@capacitor/geolocation`) and `:12` (`@capacitor/share`) are
        compiled into the app (`ios/App/CapApp-SPM/Package.swift:15-16`, and the `packageClassList` in
        `ios/App/App/capacitor.config.json`). A search for `Capacitor` in `sidequest/map.html` found 0 matches, so
        the site never calls them.
    *   Priority: Nothing breaks, but a reviewer (or Apple) asking why the app has these add-ons gets no answer from
        the README.
    *   Proposed action: Design correction

## CLAUDE.md ("The sites", lines 38 to 41)

*   **[High] Unexplained deviation**: The listed browser tests do not test a fresh build unless a "pack" step runs
    first, and that step is not listed.
    *   Design: `CLAUDE.md:39` lists the order build, checks, "browser tests `tests/web.mjs`", server tests, deploy.
        `CLAUDE.md:35` says site changes can go live once every test passes.
    *   Code: `sidequest/tests/web.mjs:9` imports `../site/_worker.js`. That file is only written by
        `DRY_RUN=1 node sidequest/site/deploy.mjs` (`sidequest/site/deploy.mjs:8`, `:80`, `:82`) and is ignored by git
        (`.gitignore:14`). The worker contains the website API copied from `server/web-api.js`
        (`deploy.mjs:45-46`). So after `node site/build.mjs` alone, the browser tests run whatever worker was packed
        last (old pages and old API), or fail to start on a fresh copy. The test file's own header gives the
        correct order (`tests/web.mjs:4`: build, then `DRY_RUN=1` deploy, then the test).
    *   Priority: The browser tests can pass against old code, and the go-live rule on line 35 trusts them.
    *   Proposed action: Design correction

*   **[Medium] Unexplained deviation**: The TCCN line names the folder but gives no build, check or deploy commands,
    although they exist and the deploy default goes to a test address, not the live site.
    *   Design: `CLAUDE.md:40` "TCCN website: `tccn/` (thecrossnetwork.co.uk)." Nothing more. `CLAUDE.md:35` asks for
        build, test, deploy for every site change.
    *   Code: `tccn/site/build.mjs`, `tccn/site/deploy.mjs` (`DRY_RUN=1` packs the worker) and `tccn/site/check.mjs`.
        `deploy.mjs:15-16` defaults to `wigan-side-quest` / `tccn-preview`. The live settings appear only in
        `tccn/README.md:38`.
    *   Priority: An agent following `CLAUDE.md` for a TCCN change has no commands to run, and the obvious deploy
        updates only the preview.
    *   Proposed action: Design correction

*   **[Medium] Unexplained deviation**: Two test suites that cover live Magpye Map code are not listed, so "every
    test passes" can be claimed without running them.
    *   Design: `CLAUDE.md:39` names only `site/check.mjs`, `tests/web.mjs` and `server/web-api.test.mjs`.
    *   Code: `sidequest/tests/flow.js` runs visitor and admin journeys on `map.html` (described in
        `sidequest/tests/README.md:3-12`, last changed 31 Dec 2026, commit `7e08150`). `sidequest/tests/ical.test.mjs`
        tests `site/ical.js`, which the build ships (`sidequest/site/build.mjs:279`). (`server/ledger.test.mjs` is
        left out on purpose here: `web-api.js` imports nothing, so the ledger code is not part of the live site.)
    *   Priority: Changes to the app's journeys or the calendar feed could go live untested.
    *   Proposed action: Design correction

*   **[Low] Unexplained deviation**: The commands only work from inside `sidequest/`, which the line does not say,
    and two of them are missing details.
    *   Design: `CLAUDE.md:39` "Build `node site/build.mjs`, ... browser tests `tests/web.mjs`, ... deploy
        `node site/deploy.mjs`."
    *   Code: there is no `site/` folder at the repository root. Each script's own header uses repository-root paths
        (`sidequest/site/build.mjs:3`, `sidequest/site/check.mjs:2`, `sidequest/site/deploy.mjs:3`,
        `sidequest/server/web-api.test.mjs:3`). The browser test entry has no `node` in front. The deploy stops
        unless the Cloudflare account ID and API token are set (`sidequest/site/deploy.mjs:15-16`, `:83`).
    *   Priority: Only wording: a wrong folder gives an obvious "cannot find module" error rather than a silent
        mistake.
    *   Proposed action: Design correction
