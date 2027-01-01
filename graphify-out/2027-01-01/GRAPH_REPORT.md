# Graph Report - The-Cross-Network-website  (2027-01-01)

## Corpus Check
- 312 files · ~516,385 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 66 file(s) not represented in the graph (top: (none) 22, .done 10, .gz 10)

## Summary
- 841 nodes · 1887 edges · 49 communities (44 shown, 5 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 29 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a0dc6760`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- web.mjs
- lib.mjs
- web-api.js
- web-api.test.mjs
- route
- insightsSweep
- dob.mjs
- socStep
- chatNet
- subbrit.mjs
- socialBack
- build.mjs
- Working with Steve (owner, The Cross Community Network CIC)
- listEvents
- pages-main.mjs
- Daily discoveries (Steve, 23 Dec 2026)
- chat.js
- tccn/site/build.mjs
- ugc-ads/build.mjs
- tccn/site/deploy.mjs
- Web support reels (Instagram-style adverts)
- steps
- esc
- The Cross Network website (TheCrossNetwork.co.uk)
- placeLd
- head
- loreHtml
- Security review of new changes, 31 December 2026
- deploy.mjs
- rec.cjs
- cams.mjs
- chat-kb.mjs
- allowed
- tccn/site/check.mjs
- 30 questions people ask about what we do (1 Jan 2027)
- img
- The Magpye Map: design drift report (31 Dec 2026)
- Drift report: TCCN website, iPhone app and "The sites" (31 Dec 2026)
- sidequest/site/check.mjs
- secCount
- remindSweep
- owners
- geoLookup
- stripeSigOk
- widgetToday
- 2026-12-30-diff.md
- Project notes: PROJECTS.md

## God Nodes (most connected - your core abstractions)
1. `route()` - 90 edges
2. `json()` - 67 edges
3. `readDoc()` - 54 edges
4. `fail()` - 53 edges
5. `putDoc()` - 51 edges
6. `limit()` - 44 edges
7. `sha()` - 37 edges
8. `rand()` - 26 edges
9. `logErr()` - 18 edges
10. `nlJoin()` - 16 edges

## Surprising Connections (you probably didn't know these)
- `sidequest/docs/AI-SUBMISSIONS.md` --references--> `aiLog()`  [INFERRED]
  docs/egm/2026-12-31-magpye-drift-report.md → sidequest/server/web-api.js
- `Summary` --references--> `aiDecide()`  [INFERRED]
  docs/egm/2026-12-31-magpye-drift-report.md → sidequest/server/web-api.js
- `tccn/README.md` --references--> `limit()`  [INFERRED]
  docs/egm/2026-12-31-tccn-drift-report.md → sidequest/server/web-api.js
- `tccn/README.md` --references--> `anHit()`  [INFERRED]
  docs/egm/2026-12-31-tccn-drift-report.md → sidequest/server/web-api.js
- `tccn/README.md` --references--> `insights()`  [INFERRED]
  docs/egm/2026-12-31-tccn-drift-report.md → sidequest/server/web-api.js

## Import Cycles
- None detected.

## Communities (49 total, 5 thin omitted)

### Community 0 - "web.mjs"
Cohesion: 0.10
Nodes (7): { chromium }, env, errs, mail, R, require, srv

### Community 1 - "lib.mjs"
Cohesion: 0.13
Nodes (24): COMPANY_NO, EMAIL, fitDesc(), footer(), header(), icon(), ICONS, JOIN_INTERESTS (+16 more)

### Community 2 - "web-api.js"
Cohesion: 0.03
Nodes (78): AI_CATS, AI_TYPES, aiParas(), aiPasses(), AN_KEEP_DAYS, AN_KINDS, AN_SITES, AUTO_KINDS (+70 more)

### Community 3 - "web-api.test.mjs"
Cohesion: 0.05
Nodes (36): AI_PEND, anClean(), anCount(), anHit(), anPrivate(), CHAT_LIMITS, CHAT_MODEL, CHAT_OFF (+28 more)

### Community 4 - "route"
Cohesion: 0.06
Nodes (129): addFreeDays(), addReceipt(), aiAccess(), aiAccessAdmin(), aiCodeFor(), aiDecide(), aiLog(), aiNum() (+121 more)

### Community 5 - "insightsSweep"
Cohesion: 0.39
Nodes (8): daysTo(), fundLine(), fundList(), fundReminders(), insEmail(), insightsSweep(), isoWeek(), weeklyDigest()

### Community 6 - "dob.mjs"
Cohesion: 0.07
Nodes (29): about(), addHave(), AN(), api(), area(), args, byArea, byKind (+21 more)

### Community 7 - "socStep"
Cohesion: 0.10
Nodes (32): camel(), capTags(), composio(), cxAccounts(), cxApi(), cxProxy(), cxProxyFull(), cxVideoFile() (+24 more)

### Community 8 - "chatNet"
Cohesion: 0.50
Nodes (3): Diff review, 1 Jan 2027 (00:46 UK hourly check), Diff review, 1 Jan 2027 (09:46 UTC hourly check), chatNet()

### Community 9 - "subbrit.mjs"
Cohesion: 0.13
Nodes (18): api(), byBatch, COMMON, DATE, DRY, embed, have, HERE (+10 more)

### Community 10 - "socialBack"
Cohesion: 0.43
Nodes (8): facebookPerson(), googlePerson(), oaBack(), oaGo(), oaKeys(), socialBack(), socialOn(), socialStart()

### Community 11 - "build.mjs"
Cohesion: 0.04
Nodes (38): a, app, ARTICLES, b, CAT, CHAT_CSS, CHAT_JS, CHAT_VER (+30 more)

### Community 12 - "Working with Steve (owner, The Cross Community Network CIC)"
Cohesion: 0.25
Nodes (7): Before every task, graphify, Hard rules, How much to do without asking, How to talk, The sites, Working with Steve (owner, The Cross Community Network CIC)

### Community 13 - "listEvents"
Cohesion: 0.60
Nodes (5): clean(), fromSkiddle(), fromTicketmaster(), httpsOnly(), isoDay()

### Community 14 - "pages-main.mjs"
Cohesion: 0.21
Nodes (24): btn(), crumbs(), ctaBand(), faqBlock(), faqLd(), hero(), IMG, ORG (+16 more)

### Community 15 - "Daily discoveries (Steve, 23 Dec 2026)"
Cohesion: 0.29
Nodes (6): Daily discoveries (Steve, 23 Dec 2026), How it runs, Old villages (Steve, 28 Dec 2026), Rules the importer keeps, Underground places (Steve, 30 Dec 2026), WW1 & WW2 defences (Steve, 30 Dec 2026)

### Community 16 - "chat.js"
Cohesion: 0.36
Nodes (12): ask(), bubble(), buildCallBack(), draw(), hush(), listen(), open(), openCallBack() (+4 more)

### Community 17 - "tccn/site/build.mjs"
Cohesion: 0.05
Nodes (24): CACHE, ccss, CHAT_DIR, cjs, css, DIST, FAQ, GROUPS (+16 more)

### Community 18 - "ugc-ads/build.mjs"
Cohesion: 0.17
Nodes (8): { ads }, args, fromAt, HERE, only, SLOTS, STORY, TAGS

### Community 19 - "tccn/site/deploy.mjs"
Cohesion: 0.20
Nodes (8): DIST, fd, files, H, HERE, R, TEXT, TYPES

### Community 20 - "Web support reels (Instagram-style adverts)"
Cohesion: 0.50
Nodes (3): Files, Web support reels (Instagram-style adverts), What a reel is

### Community 21 - "steps"
Cohesion: 0.08
Nodes (23): AFTER, BEFORE, EVENT, SHA, V, runs-on, steps, timeout-minutes (+15 more)

### Community 22 - "esc"
Cohesion: 0.32
Nodes (8): bg(), credit(), esc(), md(), mdRaw(), related(), sized(), tile()

### Community 23 - "The Cross Network website (TheCrossNetwork.co.uk)"
Cohesion: 0.29
Nodes (6): Build, check, deploy, Folders, Going live (later), Insights: website statistics, suggestions and research registers, Payments and HOLD (run from the Magpye Map admin), The Cross Network website (TheCrossNetwork.co.uk)

### Community 24 - "placeLd"
Cohesion: 0.29
Nodes (7): chips(), colsOf(), placeLd(), recRows(), slug(), sSlug(), tagSlug()

### Community 25 - "head"
Cohesion: 0.33
Nodes (6): CHAT_TAG(), fitDesc(), fitTitle(), head(), ld(), page()

### Community 27 - "loreHtml"
Cohesion: 0.67
Nodes (3): loreHtml(), loreLine(), loreOf()

### Community 28 - "Security review of new changes, 31 December 2026"
Cohesion: 0.29
Nodes (6): 14:46 UK hourly check: 7c4dabc..168db56, 97e679d..7c4dabc (hourly, 12:45 UTC), Admin restyle and map layer split (6677686..97e679d), EGM review fixes (photo credits, AI labels, archive wording), My places: save places, visited by photo, About this place, trespass advice, Security review of new changes, 31 December 2026

### Community 29 - "deploy.mjs"
Cohesion: 0.09
Nodes (18): API, ARTICLES, CHAT_KB, DIST, fd, files, { fl, RZ, up }, H (+10 more)

### Community 30 - "rec.cjs"
Cohesion: 0.09
Nodes (15): { chromium }, { execFileSync, spawn }, fs, path, [spec, outFile], { chromium }, CLIPS, cp (+7 more)

### Community 31 - "cams.mjs"
Cohesion: 0.21
Nodes (9): api(), [cmd, file], db, HERE, put(), q(), read(), ytAcct() (+1 more)

### Community 32 - "chat-kb.mjs"
Cohesion: 0.39
Nodes (8): buildKb(), descOf(), ENT, fromDir(), pageChunks(), plain(), summaryChunk(), titleOf()

### Community 33 - "allowed"
Cohesion: 0.67
Nodes (4): allowed(), levelOf(), meets(), sync()

### Community 34 - "tccn/site/check.mjs"
Cohesion: 0.11
Nodes (15): errs, HERE, hits, ideas, nav, pages, q, require (+7 more)

### Community 35 - "30 questions people ask about what we do (1 Jan 2027)"
Cohesion: 0.25
Nodes (7): 30 questions people ask about what we do (1 Jan 2027), Drone and aerial (TCCN), Heritage and days out (The Magpye Map), Next steps (not done yet), Print, logos and video (TCCN), Roots and the CIC (TCCN), Websites and Google (TCCN)

### Community 36 - "img"
Cohesion: 0.52
Nodes (7): esc(), img(), mapBand(), netSwitch(), homePage(), journalPost(), postCard()

### Community 37 - "The Magpye Map: design drift report (31 Dec 2026)"
Cohesion: 0.18
Nodes (10): sidequest/docs/AI-SUBMISSIONS.md, sidequest/docs/PDF-IMPORT.md, sidequest/marketing/find-places/README.md, sidequest/marketing/omg-daily/README.md, Summary, The Magpye Map: design drift report (31 Dec 2026), scanDoc(), scanImage() (+2 more)

### Community 38 - "Drift report: TCCN website, iPhone app and "The sites" (31 Dec 2026)"
Cohesion: 0.33
Nodes (5): CLAUDE.md ("The sites", lines 38 to 41), Drift report: TCCN website, iPhone app and "The sites" (31 Dec 2026), How this was checked, sidequest/app-shell/README.md, tccn/README.md

### Community 39 - "sidequest/site/check.mjs"
Cohesion: 0.12
Nodes (13): { chromium }, DIST, dupUrls, hdrs, links, log(), outside, PIXEL (+5 more)

### Community 41 - "remindSweep"
Cohesion: 0.20
Nodes (10): addrText(), isFrozen(), lastOnline(), mailTo(), money(), payJob(), remindOff(), remindSweep() (+2 more)

### Community 42 - "owners"
Cohesion: 0.22
Nodes (9): ageFrom(), getFile(), hiddenAccess(), isAdult(), owners(), r2File(), sendAlert(), staffEmail() (+1 more)

### Community 43 - "geoLookup"
Cohesion: 0.67
Nodes (3): geoFetch(), geoLookup(), geoNum()

### Community 48 - "2026-12-30-diff.md"
Cohesion: 0.20
Nodes (9): Review: 4200b9a (buddies video maker), Review: 4839e3f (Connections page), Review: archive stories take readers' details and photos (30 Dec 2026), Review: d5753d5 (map.html), Review: Find any town, postcode, grid reference or coordinates, Review: new map zoomed-out fix, Review: new street map (Leaflet), Review: street map for everyone, all discoveries shown (+1 more)

### Community 422 - "Project notes: PROJECTS.md"
Cohesion: 0.20
Nodes (9): In progress, Linda, AI presenter for TCCN (ON HOLD, Steve will come back to it), Magpye Map in VR (in progress, NOT live: Steve wants it fully built first), Next ideas (not started), Projects: what's built, what's waiting on you, what's next, Recently finished, Recently finished (VCFSE), Waiting on others (+1 more)

## Knowledge Gaps
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `md5Hex()` connect `socStep` to `web-api.js`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Should `web.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.09523809523809523 - nodes in this community are weakly interconnected._
- **Why does `log()` connect `sidequest/site/check.mjs` to `chat.js`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Should `lib.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `openCallBack()` connect `chat.js` to `sidequest/site/check.mjs`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Should `web-api.js` be split into smaller, more focused modules?**
  _Cohesion score 0.025 - nodes in this community are weakly interconnected._
- **Should `web-api.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.05217391304347826 - nodes in this community are weakly interconnected._