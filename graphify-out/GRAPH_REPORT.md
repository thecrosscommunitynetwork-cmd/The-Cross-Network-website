# Graph Report - The-Cross-Network-website  (2026-12-31)

## Corpus Check
- 300 files · ~494,967 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 61 file(s) not represented in the graph (top: (none) 20, .done 9, .gz 9)

## Summary
- 489 nodes · 1295 edges · 30 communities (29 shown, 1 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 11 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0ddd0891`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- web.mjs
- check.mjs
- web-api.js
- web-api.test.mjs
- route
- nlJoin
- dob.mjs
- socStep
- anHit
- subbrit.mjs
- sha
- socStep
- Working with Steve (owner, The Cross Community Network CIC)
- listEvents
- secSweep
- Daily discoveries (Steve, 23 Dec 2026)
- whoAmI
- stripeWebhook
- aiDecide
- widgetToday
- geoLookup
- logErr
- handleApi
- The Cross Network website (TheCrossNetwork.co.uk)
- socialSweep
- scanImage
- allowed
- flow.js
- 2026-12-30-diff.md
- Project notes: PROJECTS.md

## God Nodes (most connected - your core abstractions)
1. `route()` - 88 edges
2. `json()` - 65 edges
3. `readDoc()` - 54 edges
4. `fail()` - 53 edges
5. `putDoc()` - 51 edges
6. `limit()` - 43 edges
7. `sha()` - 36 edges
8. `rand()` - 26 edges
9. `logErr()` - 17 edges
10. `nlJoin()` - 16 edges

## Surprising Connections (you probably didn't know these)
- `sidequest/docs/AI-SUBMISSIONS.md` --references--> `aiLog()`  [INFERRED]
  docs/egm/2026-12-31-magpye-drift-report.md → sidequest/server/web-api.js
- `Summary` --references--> `aiDecide()`  [INFERRED]
  docs/egm/2026-12-31-magpye-drift-report.md → sidequest/server/web-api.js
- `tccn/README.md` --references--> `insights()`  [INFERRED]
  docs/egm/2026-12-31-tccn-drift-report.md → sidequest/server/web-api.js
- `tccn/README.md` --references--> `limit()`  [INFERRED]
  docs/egm/2026-12-31-tccn-drift-report.md → sidequest/server/web-api.js
- `tccn/README.md` --references--> `insightsSweep()`  [INFERRED]
  docs/egm/2026-12-31-tccn-drift-report.md → sidequest/server/web-api.js

## Import Cycles
- None detected.

## Communities (30 total, 1 thin omitted)

### Community 0 - "web.mjs"
Cohesion: 0.12
Nodes (7): { chromium }, env, errs, mail, R, require, srv

### Community 1 - "check.mjs"
Cohesion: 0.12
Nodes (12): { chromium }, DIST, dupUrls, hdrs, links, outside, PIXEL, R (+4 more)

### Community 2 - "web-api.js"
Cohesion: 0.03
Nodes (69): AI_CATS, AI_TYPES, aiPasses(), AN_KEEP_DAYS, AN_KINDS, AN_SITES, AUTO_KINDS, CAP_TAGS (+61 more)

### Community 3 - "web-api.test.mjs"
Cohesion: 0.09
Nodes (13): AI_PEND, hashtags(), LI_UPLOAD_URL, NET_DEFAULT, netSites(), SEC_SWEEP_MS, SOC_FB, SOC_FBM (+5 more)

### Community 4 - "route"
Cohesion: 0.09
Nodes (81): addFreeDays(), aiAccess(), aiAccessAdmin(), aiCodeFor(), aiLog(), aiSecret(), aiSubmit(), archiveArticles() (+73 more)

### Community 5 - "nlJoin"
Cohesion: 0.16
Nodes (27): cleanName(), contactMail(), daysTo(), drawOne(), emailGate(), escHtml(), eventMail(), fundLine() (+19 more)

### Community 6 - "dob.mjs"
Cohesion: 0.07
Nodes (29): about(), addHave(), AN(), api(), area(), args, byArea, byKind (+21 more)

### Community 7 - "socStep"
Cohesion: 0.18
Nodes (16): cxAccounts(), cxApi(), cxProxy(), cxProxyFull(), cxVideoFile(), inR2(), liLittle(), liVideoPost() (+8 more)

### Community 8 - "anHit"
Cohesion: 0.20
Nodes (9): CLAUDE.md ("The sites", lines 38 to 41), Drift report: TCCN website, iPhone app and "The sites" (31 Dec 2026), How this was checked, sidequest/app-shell/README.md, tccn/README.md, anClean(), anCount(), anHit() (+1 more)

### Community 9 - "subbrit.mjs"
Cohesion: 0.11
Nodes (18): api(), byBatch, COMMON, DATE, DRY, embed, have, HERE (+10 more)

### Community 10 - "sha"
Cohesion: 0.16
Nodes (23): authLink(), authVerify(), b64u(), checkCode(), declKey(), facebookPerson(), googlePerson(), inviteAccept() (+15 more)

### Community 11 - "socStep"
Cohesion: 0.26
Nodes (12): camel(), capTags(), composio(), liText(), socFb(), socId(), socIg(), socLi() (+4 more)

### Community 12 - "Working with Steve (owner, The Cross Community Network CIC)"
Cohesion: 0.25
Nodes (7): Before every task, graphify, Hard rules, How much to do without asking, How to talk, The sites, Working with Steve (owner, The Cross Community Network CIC)

### Community 13 - "listEvents"
Cohesion: 0.24
Nodes (11): archivePins(), clean(), cleanStory(), fromSkiddle(), fromTicketmaster(), getJson(), httpsOnly(), inUK() (+3 more)

### Community 14 - "secSweep"
Cohesion: 0.25
Nodes (11): autoDraw(), owners(), secCount(), secEvent(), secGuard(), secLocked(), secSelfCheck(), secSum() (+3 more)

### Community 15 - "Daily discoveries (Steve, 23 Dec 2026)"
Cohesion: 0.29
Nodes (6): Daily discoveries (Steve, 23 Dec 2026), How it runs, Old villages (Steve, 28 Dec 2026), Rules the importer keeps, Underground places (Steve, 30 Dec 2026), WW1 & WW2 defences (Steve, 30 Dec 2026)

### Community 16 - "whoAmI"
Cohesion: 0.33
Nodes (6): ageFrom(), getFile(), hiddenAccess(), isAdult(), r2File(), whoAmI()

### Community 17 - "stripeWebhook"
Cohesion: 0.15
Nodes (13): addReceipt(), addrText(), extendPaid(), hexOf(), mailTo(), money(), payBiz(), payerUid() (+5 more)

### Community 18 - "aiDecide"
Cohesion: 0.15
Nodes (11): sidequest/docs/AI-SUBMISSIONS.md, sidequest/marketing/find-places/README.md, sidequest/marketing/omg-daily/README.md, Summary, The Magpye Map: design drift report (31 Dec 2026), EGM review fixes (photo credits, AI labels, archive wording), My places: save places, visited by photo, About this place, trespass advice, Security review of new changes, 31 December 2026 (+3 more)

### Community 20 - "geoLookup"
Cohesion: 0.67
Nodes (3): geoFetch(), geoLookup(), geoNum()

### Community 21 - "logErr"
Cohesion: 0.29
Nodes (7): countVisit(), feed(), logErr(), newsCleanup(), r2Delete(), sendAlert(), sendMail()

### Community 22 - "handleApi"
Cohesion: 0.29
Nodes (7): handleApi(), netOf(), gTok(), handleAcc(), setup(), setupSocial(), stripeCall()

### Community 23 - "The Cross Network website (TheCrossNetwork.co.uk)"
Cohesion: 0.29
Nodes (6): Build, check, deploy, Folders, Going live (later), Insights: website statistics, suggestions and research registers, Payments and HOLD (run from the Magpye Map admin), The Cross Network website (TheCrossNetwork.co.uk)

### Community 24 - "socialSweep"
Cohesion: 0.40
Nodes (5): SOC_PLATS(), socCheck(), socialSweep(), socNextFree(), socRetry()

### Community 25 - "scanImage"
Cohesion: 0.50
Nodes (4): sidequest/docs/PDF-IMPORT.md, scanDoc(), scanImage(), stripJpegMeta()

### Community 26 - "allowed"
Cohesion: 0.67
Nodes (4): allowed(), levelOf(), meets(), sync()

### Community 30 - "flow.js"
Cohesion: 0.25
Nodes (4): {chromium}, fs, MOCK, R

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

- **Why does `aiDecide()` connect `aiDecide` to `web-api.js`, `route`, `logErr`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Should `web.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `tccn/README.md` connect `anHit` to `route`, `nlJoin`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **Should `check.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Should `web-api.js` be split into smaller, more focused modules?**
  _Cohesion score 0.027777777777777776 - nodes in this community are weakly interconnected._
- **Should `web-api.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.09090909090909091 - nodes in this community are weakly interconnected._
- **Should `route` be split into smaller, more focused modules?**
  _Cohesion score 0.09166666666666666 - nodes in this community are weakly interconnected._