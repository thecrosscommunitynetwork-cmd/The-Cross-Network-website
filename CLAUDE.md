## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- The graph covers our own work only (`.graphifyignore` skips `.claude/` add-ons and built files). Steve's Obsidian vault is `vault/` (start at `vault/Home.md`); refresh it with `graphify export obsidian --labels graphify-out/.graphify_labels.json --dir vault`.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

## Working with Steve (owner, The Cross Community Network CIC)

Steve is the only person who gives instructions for now. He has a chronic illness: keep effort low for him.

### Before every task
- Read this file and `PROJECTS.md` first.
- If anything in the request is unclear, don't guess: ask Steve to rewrite or explain it, in one short question.

### How to talk
- Plain English, short replies, one small step at a time. Number the steps. Ask for a screenshot when a screen might look different.
- If a short message ("post", "yes", "do it") could mean two things, ask one quick question first.

### Hard rules
- **Facts only.** Never make things up. Say clearly what was checked and what is a guess. AI pictures, AI voices and AI narrators are always labelled as AI, never shown as real photos or real people.
- **Free first.** Always use free tools and options. Never spend money or paid credits without asking first.
- **Social media: TCCN only.** Post only to The Cross Community Network: Instagram ig_user_id 29599481219692744, Facebook Page 420313497842997, The Magpye Map Facebook Page 1195424350512418 (added by Steve on 22 Dec 2026, only for posts ticked for it), the TCCN YouTube channel ("The CIC Insider", named by Steve on 23 Dec 2026) for TCCN videos, Steve's YouTube channel "OMG Exploring" for animated Magpye Map story videos only, never text posts, each ending with "OMG Exploring is affiliated with The Magpye Map" (his choice, 23 Dec 2026), and the TCCN TikTok account the.cross.network (added by Steve on 23 Dec 2026, videos only, sent to TikTok drafts). Never Steve's personal accounts, with one exception Steve chose on 16 Dec 2026: his own LinkedIn profile, only for posts he ticks "LinkedIn" on. Nothing posts until Steve presses Approve in the admin panel.
- **Privacy.** Never put member data, emails, keys or one-time links in git, chat or other websites. Member photos only with permission, credited by first name, never under-16s.
- **Upgrade, don't replace.** When Steve shares a new tool or idea, add it to what we already have as a new feature. Never swap out or remove a working tool, skill or video maker unless he asks.
- **Copyright.** Reword sources in our own words with credit; never copy text or photos.
- **Defence of Britain data (Steve's choice, 30 Dec 2026).** The "WW1 & WW2 defences" map layer comes from the Defence of Britain Archive (© Council for British Archaeology, via the Archaeology Data Service, doi:10.5284/1000327) under the ADS Terms of Use: it stays free for everyone (never locked, never behind paid membership, never sold or used in paid or monetised content), every pin credits the CBA and ADS, and our own wording for those pins is public domain. eDoB Online (edobmap.com) is linked for photos, never copied. Subterranea Britannica places are written in our own words with a credit link on each pin.

### How much to do without asking
- Build, test, deploy, then tell Steve. Site changes can go live once every test passes.
- Ask first for: spending money, posting to social media, deleting anything, and account or domain settings.

### The sites
- Magpye Map: `sidequest/` (themagpyemap.co.uk). Run these from inside `sidequest/`, in this order: build `SITE_URL=https://themagpyemap.co.uk node site/build.mjs`, checks `node site/check.mjs`, pack `DRY_RUN=1 node site/deploy.mjs` (the browser tests use the packed `site/_worker.js`, so always pack before them), browser tests `NODE_PATH=$(npm root -g) node tests/web.mjs`, flow tests `NODE_PATH=$(npm root -g) node tests/flow.js`, calendar tests `node --test tests/ical.test.mjs`, server tests `node --test server/web-api.test.mjs`, deploy `node site/deploy.mjs` (needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`). "Every test passes" means all six.
- TCCN website: `tccn/` (thecrossnetwork.co.uk). From the repository root: build `node tccn/site/build.mjs`, checks `node tccn/site/check.mjs`, pack `DRY_RUN=1 node tccn/site/deploy.mjs`, deploy live with `PAGES_PROJECT=thecrossnetwork PAGES_BRANCH=main node tccn/site/deploy.mjs` (without those two settings it only updates the test copy). Its forms and sign-ups use the Magpye Map API (see `tccn/README.md`).
- Reviews: Google's Elephant-Goldfish Model plugin (`egm@egm`, turned on in `.claude/settings.json`) checks design documents against the code; reports go in `docs/egm/`. Strix security skills are in `.claude/skills/` (they need Docker and an AI key, or a Strix Cloud account, so they are not run yet).
- Keep `PROJECTS.md` up to date when work finishes or something starts waiting on Steve.
