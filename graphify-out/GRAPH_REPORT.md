# Graph Report - The-Cross-Network-website  (2026-12-30)

## Corpus Check
- 295 files · ~485,655 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 59 file(s) not represented in the graph (top: (none) 20, .done 8, .gz 8)

## Summary
- 458 nodes · 1250 edges · 23 communities (22 shown, 1 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `eb22db54`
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
- putDoc
- subbrit.mjs
- stripeWebhook
- socialBack
- Working with Steve (owner, The Cross Community Network CIC)
- listEvents
- fundReminders
- Daily discoveries (Steve, 23 Dec 2026)
- whoAmI
- anHit
- secCount
- widgetToday
- flow.js
- 2026-12-30-diff.md
- Project notes: PROJECTS.md

## God Nodes (most connected - your core abstractions)
1. `route()` - 87 edges
2. `json()` - 64 edges
3. `readDoc()` - 54 edges
4. `fail()` - 52 edges
5. `putDoc()` - 51 edges
6. `limit()` - 41 edges
7. `sha()` - 35 edges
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

## Communities (23 total, 1 thin omitted)

### Community 0 - "web.mjs"
Cohesion: 0.12
Nodes (7): { chromium }, env, errs, mail, R, require, srv

### Community 1 - "check.mjs"
Cohesion: 0.12
Nodes (12): { chromium }, DIST, dupUrls, hdrs, links, outside, PIXEL, R (+4 more)

### Community 2 - "web-api.js"
Cohesion: 0.03
Nodes (66): AI_CATS, AI_TYPES, AN_KEEP_DAYS, AN_KINDS, AN_SITES, AUTO_KINDS, CAP_TAGS, DISC_CATS (+58 more)

### Community 3 - "web-api.test.mjs"
Cohesion: 0.05
Nodes (49): AI_PEND, aiDecide(), aiLog(), aiNum(), aiParas(), aiSubmit(), allowed(), handleApi() (+41 more)

### Community 4 - "route"
Cohesion: 0.11
Nodes (53): aiAccess(), aiAccessAdmin(), aiCodeFor(), aiPasses(), aiSecret(), archiveArticles(), archivePins(), authVerify() (+45 more)

### Community 5 - "limit"
Cohesion: 0.15
Nodes (41): authLink(), authStart(), b64u(), cleanName(), contactMail(), countVisit(), declKey(), emailGate() (+33 more)

### Community 6 - "dob.mjs"
Cohesion: 0.07
Nodes (29): about(), addHave(), AN(), api(), area(), args, byArea, byKind (+21 more)

### Community 7 - "socStep"
Cohesion: 0.11
Nodes (29): camel(), capTags(), composio(), cxAccounts(), cxApi(), cxProxy(), cxProxyFull(), cxVideoFile() (+21 more)

### Community 8 - "putDoc"
Cohesion: 0.15
Nodes (22): addFreeDays(), autoDraw(), banNet(), drawOne(), isFrozen(), linkedToFrozen(), noteSeen(), owners() (+14 more)

### Community 9 - "subbrit.mjs"
Cohesion: 0.11
Nodes (18): api(), byBatch, COMMON, DATE, DRY, embed, have, HERE (+10 more)

### Community 10 - "stripeWebhook"
Cohesion: 0.15
Nodes (13): addReceipt(), addrText(), extendPaid(), hexOf(), mailTo(), money(), payBiz(), payerUid() (+5 more)

### Community 11 - "socialBack"
Cohesion: 0.33
Nodes (10): facebookPerson(), googlePerson(), leadStop(), oaBack(), oaGo(), oaKeys(), sameStr(), socialBack() (+2 more)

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

### Community 17 - "anHit"
Cohesion: 0.50
Nodes (4): anClean(), anCount(), anHit(), anPrivate()

### Community 18 - "secCount"
Cohesion: 0.67
Nodes (3): secCount(), secSum(), secWin()

### Community 30 - "flow.js"
Cohesion: 0.25
Nodes (4): {chromium}, fs, MOCK, R

### Community 48 - "2026-12-30-diff.md"
Cohesion: 0.22
Nodes (8): Review: 4200b9a (buddies video maker), Review: 4839e3f (Connections page), Review: archive stories take readers' details and photos (30 Dec 2026), Review: d5753d5 (map.html), Review: new map zoomed-out fix, Review: new street map (Leaflet), Review: street map for everyone, all discoveries shown, Review: WW1 & WW2 defences and Underground places layers

### Community 422 - "Project notes: PROJECTS.md"
Cohesion: 0.20
Nodes (9): In progress, Linda, AI presenter for TCCN (ON HOLD, Steve will come back to it), Magpye Map in VR (in progress, NOT live: Steve wants it fully built first), Next ideas (not started), Projects: what's built, what's waiting on you, what's next, Recently finished, Recently finished (VCFSE), Waiting on others (+1 more)

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `route()` connect `route` to `web-api.js`, `web-api.test.mjs`, `limit`, `socStep`, `putDoc`, `stripeWebhook`, `socialBack`, `listEvents`, `fundReminders`, `whoAmI`, `anHit`, `widgetToday`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Should `web.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `handleApi()` connect `web-api.test.mjs` to `web-api.js`, `route`, `limit`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Should `check.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `json()` connect `route` to `web-api.js`, `web-api.test.mjs`, `limit`, `socStep`, `putDoc`, `stripeWebhook`, `listEvents`, `anHit`, `widgetToday`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Should `web-api.js` be split into smaller, more focused modules?**
  _Cohesion score 0.028985507246376812 - nodes in this community are weakly interconnected._
- **Should `web-api.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.0514216575922565 - nodes in this community are weakly interconnected._