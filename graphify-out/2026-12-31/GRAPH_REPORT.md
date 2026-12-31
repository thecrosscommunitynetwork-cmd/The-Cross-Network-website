# Graph Report - The-Cross-Network-website  (2026-12-31)

## Corpus Check
- 300 files · ~498,248 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 61 file(s) not represented in the graph (top: (none) 20, .done 9, .gz 9)

## Summary
- 561 nodes · 1398 edges · 37 communities (33 shown, 4 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 17 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7c4dabc7`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- web.mjs
- check.mjs
- web-api.js
- web-api.test.mjs
- route
- escHtml
- dob.mjs
- socStep
- anHit
- subbrit.mjs
- socialBack
- build.mjs
- Working with Steve (owner, The Cross Community Network CIC)
- listEvents
- safetyReport
- Daily discoveries (Steve, 23 Dec 2026)
- whoAmI
- addReceipt
- scanImage
- widgetToday
- geoLookup
- payJob
- esc
- The Cross Network website (TheCrossNetwork.co.uk)
- placeLd
- head
- loreHtml
- handleApi
- secSweep
- flow.js
- logErr
- socialSweep
- allowed
- secSum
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
10. `nlJoin()` - 16 edges

## Surprising Connections (you probably didn't know these)
- `Summary` --references--> `aiDecide()`  [INFERRED]
  docs/egm/2026-12-31-magpye-drift-report.md → sidequest/server/web-api.js
- `sidequest/docs/AI-SUBMISSIONS.md` --references--> `aiLog()`  [INFERRED]
  docs/egm/2026-12-31-magpye-drift-report.md → sidequest/server/web-api.js
- `tccn/README.md` --references--> `insights()`  [INFERRED]
  docs/egm/2026-12-31-tccn-drift-report.md → sidequest/server/web-api.js
- `tccn/README.md` --references--> `limit()`  [INFERRED]
  docs/egm/2026-12-31-tccn-drift-report.md → sidequest/server/web-api.js
- `tccn/README.md` --references--> `insightsSweep()`  [INFERRED]
  docs/egm/2026-12-31-tccn-drift-report.md → sidequest/server/web-api.js

## Import Cycles
- None detected.

## Communities (37 total, 4 thin omitted)

### Community 0 - "web.mjs"
Cohesion: 0.12
Nodes (7): { chromium }, env, errs, mail, R, require, srv

### Community 1 - "check.mjs"
Cohesion: 0.12
Nodes (12): { chromium }, DIST, dupUrls, hdrs, links, outside, PIXEL, R (+4 more)

### Community 2 - "web-api.js"
Cohesion: 0.03
Nodes (72): AI_CATS, AI_TYPES, aiParas(), aiPasses(), AN_KEEP_DAYS, AN_KINDS, AN_SITES, AUTO_KINDS (+64 more)

### Community 3 - "web-api.test.mjs"
Cohesion: 0.09
Nodes (14): AI_PEND, extendPaid(), hashtags(), LI_UPLOAD_URL, NET_DEFAULT, netSites(), SEC_SWEEP_MS, SOC_FB (+6 more)

### Community 4 - "route"
Cohesion: 0.08
Nodes (99): addFreeDays(), aiAccess(), aiAccessAdmin(), aiCodeFor(), aiDecide(), aiLog(), aiNum(), aiSecret() (+91 more)

### Community 5 - "escHtml"
Cohesion: 0.18
Nodes (19): daysTo(), declKey(), drawOne(), escHtml(), eventMail(), fundLine(), fundList(), fundReminders() (+11 more)

### Community 6 - "dob.mjs"
Cohesion: 0.07
Nodes (29): about(), addHave(), AN(), api(), area(), args, byArea, byKind (+21 more)

### Community 7 - "socStep"
Cohesion: 0.11
Nodes (29): camel(), capTags(), composio(), cxAccounts(), cxApi(), cxProxy(), cxProxyFull(), cxVideoFile() (+21 more)

### Community 8 - "anHit"
Cohesion: 0.20
Nodes (9): CLAUDE.md ("The sites", lines 38 to 41), Drift report: TCCN website, iPhone app and "The sites" (31 Dec 2026), How this was checked, sidequest/app-shell/README.md, tccn/README.md, anClean(), anCount(), anHit() (+1 more)

### Community 9 - "subbrit.mjs"
Cohesion: 0.11
Nodes (18): api(), byBatch, COMMON, DATE, DRY, embed, have, HERE (+10 more)

### Community 10 - "socialBack"
Cohesion: 0.29
Nodes (11): facebookPerson(), googlePerson(), hexOf(), oaBack(), oaGo(), oaKeys(), sameStr(), socialBack() (+3 more)

### Community 11 - "build.mjs"
Cohesion: 0.05
Nodes (33): a, app, ARTICLES, b, CAT, { chromium }, COL_PIC, COL_SLUG (+25 more)

### Community 12 - "Working with Steve (owner, The Cross Community Network CIC)"
Cohesion: 0.25
Nodes (7): Before every task, graphify, Hard rules, How much to do without asking, How to talk, The sites, Working with Steve (owner, The Cross Community Network CIC)

### Community 13 - "listEvents"
Cohesion: 0.27
Nodes (10): archivePins(), clean(), fromSkiddle(), fromTicketmaster(), getJson(), httpsOnly(), inUK(), isoDay() (+2 more)

### Community 14 - "safetyReport"
Cohesion: 0.29
Nodes (7): banNet(), isFrozen(), lastOnline(), linkedToFrozen(), remindSweep(), safetyReport(), sendAlert()

### Community 15 - "Daily discoveries (Steve, 23 Dec 2026)"
Cohesion: 0.29
Nodes (6): Daily discoveries (Steve, 23 Dec 2026), How it runs, Old villages (Steve, 28 Dec 2026), Rules the importer keeps, Underground places (Steve, 30 Dec 2026), WW1 & WW2 defences (Steve, 30 Dec 2026)

### Community 16 - "whoAmI"
Cohesion: 0.22
Nodes (9): ageFrom(), archiveArticles(), cleanStory(), getFile(), hiddenAccess(), isAdult(), isPaidMember(), r2File() (+1 more)

### Community 18 - "scanImage"
Cohesion: 0.20
Nodes (9): sidequest/docs/AI-SUBMISSIONS.md, sidequest/docs/PDF-IMPORT.md, sidequest/marketing/find-places/README.md, sidequest/marketing/omg-daily/README.md, Summary, The Magpye Map: design drift report (31 Dec 2026), scanDoc(), scanImage() (+1 more)

### Community 20 - "geoLookup"
Cohesion: 0.67
Nodes (3): geoFetch(), geoLookup(), geoNum()

### Community 21 - "payJob"
Cohesion: 0.29
Nodes (7): addrText(), mailTo(), money(), payJob(), remindOff(), remindToken(), sendReminder()

### Community 22 - "esc"
Cohesion: 0.19
Nodes (12): 97e679d..7c4dabc (hourly, 12:45 UTC), Admin restyle and map layer split (6677686..97e679d), EGM review fixes (photo credits, AI labels, archive wording), My places: save places, visited by photo, About this place, trespass advice, Security review of new changes, 31 December 2026, bg(), credit(), esc() (+4 more)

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

### Community 29 - "secSweep"
Cohesion: 0.40
Nodes (6): autoDraw(), owners(), secLocked(), secSelfCheck(), secSweep(), staffEmail()

### Community 30 - "flow.js"
Cohesion: 0.25
Nodes (4): {chromium}, fs, MOCK, R

### Community 31 - "logErr"
Cohesion: 0.33
Nodes (6): countVisit(), feed(), logErr(), newsCleanup(), r2Delete(), sendMail()

### Community 32 - "socialSweep"
Cohesion: 0.40
Nodes (5): SOC_PLATS(), socCheck(), socialSweep(), socNextFree(), socRetry()

### Community 33 - "allowed"
Cohesion: 0.67
Nodes (4): allowed(), levelOf(), meets(), sync()

### Community 48 - "2026-12-30-diff.md"
Cohesion: 0.20
Nodes (9): Review: 4200b9a (buddies video maker), Review: 4839e3f (Connections page), Review: archive stories take readers' details and photos (30 Dec 2026), Review: d5753d5 (map.html), Review: Find any town, postcode, grid reference or coordinates, Review: new map zoomed-out fix, Review: new street map (Leaflet), Review: street map for everyone, all discoveries shown (+1 more)

### Community 422 - "Project notes: PROJECTS.md"
Cohesion: 0.20
Nodes (9): In progress, Linda, AI presenter for TCCN (ON HOLD, Steve will come back to it), Magpye Map in VR (in progress, NOT live: Steve wants it fully built first), Next ideas (not started), Projects: what's built, what's waiting on you, what's next, Recently finished, Recently finished (VCFSE), Waiting on others (+1 more)

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `aiDecide()` connect `route` to `scanImage`, `web-api.js`, `esc`, `logErr`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Should `web.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `tccn/README.md` connect `anHit` to `route`, `escHtml`?**
  _High betweenness centrality (0.016) - this node is a cross-community bridge._
- **Should `check.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `EGM review fixes (photo credits, AI labels, archive wording)` connect `esc` to `route`?**
  _High betweenness centrality (0.016) - this node is a cross-community bridge._
- **Should `web-api.js` be split into smaller, more focused modules?**
  _Cohesion score 0.02702702702702703 - nodes in this community are weakly interconnected._
- **Should `web-api.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._