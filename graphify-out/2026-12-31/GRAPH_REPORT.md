# Graph Report - The-Cross-Network-website  (2026-12-30)

## Corpus Check
- 295 files · ~487,316 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 59 file(s) not represented in the graph (top: (none) 20, .done 8, .gz 8)

## Summary
- 465 nodes · 1266 edges · 24 communities (23 shown, 1 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `91282f39`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- web.mjs
- check.mjs
- web-api.js
- web-api.test.mjs
- route
- limit
- dob.mjs
- socStep
- secSweep
- subbrit.mjs
- socialBack
- socStep
- Working with Steve (owner, The Cross Community Network CIC)
- listEvents
- fundReminders
- Daily discoveries (Steve, 23 Dec 2026)
- whoAmI
- payJob
- socialSweep
- widgetToday
- geoLookup
- flow.js
- 2026-12-30-diff.md
- Project notes: PROJECTS.md

## God Nodes (most connected - your core abstractions)
1. `route()` - 88 edges
2. `json()` - 65 edges
3. `readDoc()` - 54 edges
4. `fail()` - 53 edges
5. `putDoc()` - 51 edges
6. `limit()` - 42 edges
7. `sha()` - 36 edges
8. `rand()` - 26 edges
9. `logErr()` - 17 edges
10. `nlJoin()` - 16 edges

## Surprising Connections (you probably didn't know these)
- `handleAcc()` --calls--> `handleApi()`  [EXTRACTED]
  sidequest/server/web-api.test.mjs → sidequest/server/web-api.js
- `stripeCall()` --calls--> `handleApi()`  [EXTRACTED]
  sidequest/server/web-api.test.mjs → sidequest/server/web-api.js
- `setup()` --calls--> `handleApi()`  [EXTRACTED]
  sidequest/server/web-api.test.mjs → sidequest/server/web-api.js

## Import Cycles
- None detected.

## Communities (24 total, 1 thin omitted)

### Community 0 - "web.mjs"
Cohesion: 0.12
Nodes (7): { chromium }, env, errs, mail, R, require, srv

### Community 1 - "check.mjs"
Cohesion: 0.12
Nodes (12): { chromium }, DIST, dupUrls, hdrs, links, outside, PIXEL, R (+4 more)

### Community 2 - "web-api.js"
Cohesion: 0.03
Nodes (69): AI_CATS, AI_TYPES, aiParas(), AN_KEEP_DAYS, AN_KINDS, AN_SITES, AUTO_KINDS, CAP_TAGS (+61 more)

### Community 3 - "web-api.test.mjs"
Cohesion: 0.06
Nodes (37): AI_PEND, allowed(), anClean(), anCount(), anHit(), anPrivate(), cleanStory(), countVisit() (+29 more)

### Community 4 - "route"
Cohesion: 0.10
Nodes (72): addFreeDays(), aiAccess(), aiAccessAdmin(), aiCodeFor(), aiDecide(), aiLog(), aiNum(), aiPasses() (+64 more)

### Community 5 - "limit"
Cohesion: 0.14
Nodes (39): authLink(), authVerify(), b64u(), checkCode(), cleanName(), contactMail(), declKey(), drawOne() (+31 more)

### Community 6 - "dob.mjs"
Cohesion: 0.07
Nodes (29): about(), addHave(), AN(), api(), area(), args, byArea, byKind (+21 more)

### Community 7 - "socStep"
Cohesion: 0.18
Nodes (16): cxAccounts(), cxApi(), cxProxy(), cxProxyFull(), cxVideoFile(), inR2(), liLittle(), liVideoPost() (+8 more)

### Community 8 - "secSweep"
Cohesion: 0.14
Nodes (18): autoDraw(), banNet(), isFrozen(), lastOnline(), linkedToFrozen(), owners(), remindSweep(), safetyReport() (+10 more)

### Community 9 - "subbrit.mjs"
Cohesion: 0.11
Nodes (18): api(), byBatch, COMMON, DATE, DRY, embed, have, HERE (+10 more)

### Community 10 - "socialBack"
Cohesion: 0.15
Nodes (18): addReceipt(), extendPaid(), facebookPerson(), googlePerson(), hexOf(), oaBack(), oaGo(), oaKeys() (+10 more)

### Community 11 - "socStep"
Cohesion: 0.26
Nodes (12): camel(), capTags(), composio(), liText(), socFb(), socId(), socIg(), socLi() (+4 more)

### Community 12 - "Working with Steve (owner, The Cross Community Network CIC)"
Cohesion: 0.25
Nodes (7): Before every task, graphify, Hard rules, How much to do without asking, How to talk, The sites, Working with Steve (owner, The Cross Community Network CIC)

### Community 13 - "listEvents"
Cohesion: 0.36
Nodes (8): clean(), fromSkiddle(), fromTicketmaster(), getJson(), httpsOnly(), inUK(), isoDay(), listEvents()

### Community 14 - "fundReminders"
Cohesion: 0.39
Nodes (8): daysTo(), fundLine(), fundList(), fundReminders(), insEmail(), insightsSweep(), isoWeek(), weeklyDigest()

### Community 15 - "Daily discoveries (Steve, 23 Dec 2026)"
Cohesion: 0.29
Nodes (6): Daily discoveries (Steve, 23 Dec 2026), How it runs, Old villages (Steve, 28 Dec 2026), Rules the importer keeps, Underground places (Steve, 30 Dec 2026), WW1 & WW2 defences (Steve, 30 Dec 2026)

### Community 16 - "whoAmI"
Cohesion: 0.33
Nodes (6): ageFrom(), getFile(), hiddenAccess(), isAdult(), r2File(), whoAmI()

### Community 17 - "payJob"
Cohesion: 0.29
Nodes (7): addrText(), mailTo(), money(), payJob(), remindOff(), remindToken(), sendReminder()

### Community 18 - "socialSweep"
Cohesion: 0.40
Nodes (5): SOC_PLATS(), socCheck(), socialSweep(), socNextFree(), socRetry()

### Community 20 - "geoLookup"
Cohesion: 0.67
Nodes (3): geoFetch(), geoLookup(), geoNum()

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

- **Why does `route()` connect `route` to `web-api.js`, `web-api.test.mjs`, `limit`, `secSweep`, `socialBack`, `listEvents`, `fundReminders`, `whoAmI`, `payJob`, `socialSweep`, `widgetToday`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Should `web.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `handleApi()` connect `web-api.test.mjs` to `web-api.js`, `route`, `limit`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Should `check.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `json()` connect `route` to `web-api.js`, `web-api.test.mjs`, `limit`, `socialBack`, `listEvents`, `widgetToday`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Should `web-api.js` be split into smaller, more focused modules?**
  _Cohesion score 0.027777777777777776 - nodes in this community are weakly interconnected._
- **Should `web-api.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.05507246376811594 - nodes in this community are weakly interconnected._