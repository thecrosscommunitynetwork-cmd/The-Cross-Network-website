# Graph Report - The-Cross-Network-website  (2026-12-31)

## Corpus Check
- 301 files · ~500,073 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 63 file(s) not represented in the graph (top: (none) 21, .done 9, .gz 9)

## Summary
- 719 nodes · 1711 edges · 38 communities (37 shown, 1 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 23 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1a075dd2`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- web.mjs
- check.mjs
- web-api.js
- web-api.test.mjs
- route
- insightsSweep
- dob.mjs
- socStep
- anHit
- subbrit.mjs
- socialBack
- build.mjs
- Working with Steve (owner, The Cross Community Network CIC)
- listEvents
- logErr
- Daily discoveries (Steve, 23 Dec 2026)
- whoAmI
- tccn/site/build.mjs
- scanImage
- lib.mjs
- pages-main.mjs
- steps
- esc
- The Cross Network website (TheCrossNetwork.co.uk)
- placeLd
- head
- loreHtml
- handleApi
- deploy.mjs
- flow.js
- cams.mjs
- socialSweep
- allowed
- socStep
- img
- 2026-12-30-diff.md
- Project notes: PROJECTS.md

## God Nodes (most connected - your core abstractions)
1. `route()` - 89 edges
2. `json()` - 66 edges
3. `readDoc()` - 54 edges
4. `fail()` - 53 edges
5. `putDoc()` - 51 edges
6. `limit()` - 43 edges
7. `sha()` - 36 edges
8. `rand()` - 26 edges
9. `logErr()` - 17 edges
10. `icon()` - 16 edges

## Surprising Connections (you probably didn't know these)
- `Summary` --references--> `aiDecide()`  [INFERRED]
  docs/egm/2026-12-31-magpye-drift-report.md → sidequest/server/web-api.js
- `sidequest/docs/AI-SUBMISSIONS.md` --references--> `aiLog()`  [INFERRED]
  docs/egm/2026-12-31-magpye-drift-report.md → sidequest/server/web-api.js
- `tccn/README.md` --references--> `insights()`  [INFERRED]
  docs/egm/2026-12-31-tccn-drift-report.md → sidequest/server/web-api.js
- `tccn/README.md` --references--> `limit()`  [INFERRED]
  docs/egm/2026-12-31-tccn-drift-report.md → sidequest/server/web-api.js
- `tccn/README.md` --references--> `anHit()`  [INFERRED]
  docs/egm/2026-12-31-tccn-drift-report.md → sidequest/server/web-api.js

## Import Cycles
- None detected.

## Communities (38 total, 1 thin omitted)

### Community 0 - "web.mjs"
Cohesion: 0.12
Nodes (7): { chromium }, env, errs, mail, R, require, srv

### Community 1 - "check.mjs"
Cohesion: 0.12
Nodes (12): { chromium }, DIST, dupUrls, hdrs, links, outside, PIXEL, R (+4 more)

### Community 2 - "web-api.js"
Cohesion: 0.03
Nodes (79): AI_CATS, AI_TYPES, aiParas(), aiPasses(), AN_KEEP_DAYS, AN_KINDS, AN_SITES, AUTO_KINDS (+71 more)

### Community 3 - "web-api.test.mjs"
Cohesion: 0.08
Nodes (16): AI_PEND, extendPaid(), hashtags(), LI_UPLOAD_URL, NET_DEFAULT, netSites(), newsCleanup(), r2Delete() (+8 more)

### Community 4 - "route"
Cohesion: 0.07
Nodes (117): addFreeDays(), addReceipt(), aiAccess(), aiAccessAdmin(), aiCodeFor(), aiDecide(), aiLog(), aiNum() (+109 more)

### Community 5 - "insightsSweep"
Cohesion: 0.19
Nodes (13): CLAUDE.md ("The sites", lines 38 to 41), Drift report: TCCN website, iPhone app and "The sites" (31 Dec 2026), How this was checked, sidequest/app-shell/README.md, tccn/README.md, daysTo(), fundLine(), fundList() (+5 more)

### Community 6 - "dob.mjs"
Cohesion: 0.07
Nodes (29): about(), addHave(), AN(), api(), area(), args, byArea, byKind (+21 more)

### Community 7 - "socStep"
Cohesion: 0.18
Nodes (16): cxAccounts(), cxApi(), cxProxy(), cxProxyFull(), cxVideoFile(), inR2(), liLittle(), liVideoPost() (+8 more)

### Community 8 - "anHit"
Cohesion: 0.50
Nodes (4): anClean(), anCount(), anHit(), anPrivate()

### Community 9 - "subbrit.mjs"
Cohesion: 0.13
Nodes (18): api(), byBatch, COMMON, DATE, DRY, embed, have, HERE (+10 more)

### Community 10 - "socialBack"
Cohesion: 0.43
Nodes (8): facebookPerson(), googlePerson(), oaBack(), oaGo(), oaKeys(), socialBack(), socialOn(), socialStart()

### Community 11 - "build.mjs"
Cohesion: 0.04
Nodes (35): a, app, ARTICLES, b, CAT, { chromium }, COL_PIC, COL_SLUG (+27 more)

### Community 12 - "Working with Steve (owner, The Cross Community Network CIC)"
Cohesion: 0.25
Nodes (7): Before every task, graphify, Hard rules, How much to do without asking, How to talk, The sites, Working with Steve (owner, The Cross Community Network CIC)

### Community 13 - "listEvents"
Cohesion: 0.24
Nodes (11): archivePins(), clean(), cleanStory(), fromSkiddle(), fromTicketmaster(), getJson(), httpsOnly(), inUK() (+3 more)

### Community 14 - "logErr"
Cohesion: 0.09
Nodes (25): addrText(), banNet(), countVisit(), feed(), isFrozen(), lastOnline(), linkedToFrozen(), logErr() (+17 more)

### Community 15 - "Daily discoveries (Steve, 23 Dec 2026)"
Cohesion: 0.29
Nodes (6): Daily discoveries (Steve, 23 Dec 2026), How it runs, Old villages (Steve, 28 Dec 2026), Rules the importer keeps, Underground places (Steve, 30 Dec 2026), WW1 & WW2 defences (Steve, 30 Dec 2026)

### Community 16 - "whoAmI"
Cohesion: 0.33
Nodes (6): ageFrom(), getFile(), hiddenAccess(), isAdult(), r2File(), whoAmI()

### Community 17 - "tccn/site/build.mjs"
Cohesion: 0.05
Nodes (21): CACHE, css, DIST, FAQ, GROUPS, HERE, JDIR, js (+13 more)

### Community 18 - "scanImage"
Cohesion: 0.20
Nodes (9): sidequest/docs/AI-SUBMISSIONS.md, sidequest/docs/PDF-IMPORT.md, sidequest/marketing/find-places/README.md, sidequest/marketing/omg-daily/README.md, Summary, The Magpye Map: design drift report (31 Dec 2026), scanDoc(), scanImage() (+1 more)

### Community 19 - "lib.mjs"
Cohesion: 0.14
Nodes (24): COMPANY_NO, EMAIL, faqLd(), fitDesc(), footer(), header(), icon(), ICONS (+16 more)

### Community 20 - "pages-main.mjs"
Cohesion: 0.20
Nodes (24): btn(), crumbs(), ctaBand(), hero(), IMG, NETWORK, ORG, reviewsBlock() (+16 more)

### Community 21 - "steps"
Cohesion: 0.08
Nodes (23): AFTER, BEFORE, EVENT, SHA, V, runs-on, steps, timeout-minutes (+15 more)

### Community 22 - "esc"
Cohesion: 0.18
Nodes (13): 97e679d..7c4dabc (hourly, 12:45 UTC), Admin restyle and map layer split (6677686..97e679d), EGM review fixes (photo credits, AI labels, archive wording), My places: save places, visited by photo, About this place, trespass advice, Security review of new changes, 31 December 2026, bg(), credit(), esc() (+5 more)

### Community 23 - "The Cross Network website (TheCrossNetwork.co.uk)"
Cohesion: 0.29
Nodes (6): Build, check, deploy, Folders, Going live (later), Insights: website statistics, suggestions and research registers, Payments and HOLD (run from the Magpye Map admin), The Cross Network website (TheCrossNetwork.co.uk)

### Community 24 - "placeLd"
Cohesion: 0.29
Nodes (7): chips(), colsOf(), placeLd(), recRows(), slug(), sSlug(), tagSlug()

### Community 25 - "head"
Cohesion: 0.40
Nodes (5): fitDesc(), fitTitle(), head(), ld(), page()

### Community 27 - "loreHtml"
Cohesion: 0.67
Nodes (3): loreHtml(), loreLine(), loreOf()

### Community 28 - "handleApi"
Cohesion: 0.29
Nodes (7): handleApi(), netOf(), gTok(), handleAcc(), setup(), setupSocial(), stripeCall()

### Community 29 - "deploy.mjs"
Cohesion: 0.11
Nodes (16): API, ARTICLES, DIST, fd, files, { fl, RZ, up }, H, HERE (+8 more)

### Community 30 - "flow.js"
Cohesion: 0.25
Nodes (4): {chromium}, fs, MOCK, R

### Community 31 - "cams.mjs"
Cohesion: 0.17
Nodes (9): api(), [cmd, file], db, HERE, put(), q(), read(), ytAcct() (+1 more)

### Community 32 - "socialSweep"
Cohesion: 0.40
Nodes (5): SOC_PLATS(), socCheck(), socialSweep(), socNextFree(), socRetry()

### Community 33 - "allowed"
Cohesion: 0.67
Nodes (4): allowed(), levelOf(), meets(), sync()

### Community 34 - "socStep"
Cohesion: 0.26
Nodes (12): camel(), capTags(), composio(), liText(), socFb(), socId(), socIg(), socLi() (+4 more)

### Community 35 - "img"
Cohesion: 0.48
Nodes (7): esc(), faqBlock(), img(), mapBand(), netSwitch(), journalPost(), postCard()

### Community 48 - "2026-12-30-diff.md"
Cohesion: 0.20
Nodes (9): Review: 4200b9a (buddies video maker), Review: 4839e3f (Connections page), Review: archive stories take readers' details and photos (30 Dec 2026), Review: d5753d5 (map.html), Review: Find any town, postcode, grid reference or coordinates, Review: new map zoomed-out fix, Review: new street map (Leaflet), Review: street map for everyone, all discoveries shown (+1 more)

### Community 422 - "Project notes: PROJECTS.md"
Cohesion: 0.20
Nodes (9): In progress, Linda, AI presenter for TCCN (ON HOLD, Steve will come back to it), Magpye Map in VR (in progress, NOT live: Steve wants it fully built first), Next ideas (not started), Projects: what's built, what's waiting on you, what's next, Recently finished, Recently finished (VCFSE), Waiting on others (+1 more)

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `md5Hex()` connect `socStep` to `web-api.js`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Should `web.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `aiDecide()` connect `route` to `web-api.test.mjs`, `scanImage`, `web-api.js`, `esc`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **Should `check.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `tccn/README.md` connect `insightsSweep` to `anHit`, `route`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Should `web-api.js` be split into smaller, more focused modules?**
  _Cohesion score 0.025925925925925925 - nodes in this community are weakly interconnected._
- **Should `web-api.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._