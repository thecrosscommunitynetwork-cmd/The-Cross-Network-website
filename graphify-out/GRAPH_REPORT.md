# Graph Report - The-Cross-Network-website  (2027-01-02)

## Corpus Check
- 324 files · ~530,364 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 68 file(s) not represented in the graph (top: (none) 22, .done 11, .gz 11)

## Summary
- 950 nodes · 2080 edges · 64 communities (60 shown, 4 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 31 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d9551a75`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- socStep
- web.mjs
- web-api.js
- web-api.test.mjs
- route
- insightsSweep
- dob.mjs
- The Magpye Map: design drift report (31 Dec 2026)
- chatNet
- subbrit.mjs
- inviteAccept
- build.mjs
- Working with Steve (owner, The Cross Community Network CIC)
- socStep
- limit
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
- readDoc
- payJob
- handleApi
- sidequest/site/check.mjs
- secSweep
- deals.mjs
- archiveArticles
- Board review: TCCN and The Magpye Map (1 Jan 2027)
- Board brief: TCCN and The Magpye Map, January 2027
- Monopoly lens
- Offers lens
- 2026-12-30-diff.md
- Product lens
- idea.md
- printing-logos-and-video-questions-answered.md
- websites-and-google-questions-answered.md
- socialSweep
- logErr
- socialBack
- wigan-heritage-and-days-out-questions-answered.md
- geoLookup
- fromSkiddle
- drone-roof-check-questions-answered.md
- widgetToday
- cic-and-surname-questions-answered.md
- anHit
- Project notes: PROJECTS.md

## God Nodes (most connected - your core abstractions)
1. `route()` - 90 edges
2. `json()` - 67 edges
3. `readDoc()` - 54 edges
4. `putDoc()` - 52 edges
5. `fail()` - 52 edges
6. `limit()` - 45 edges
7. `sha()` - 37 edges
8. `rand()` - 27 edges
9. `icon()` - 22 edges
10. `btn()` - 19 edges

## Surprising Connections (you probably didn't know these)
- `sidequest/docs/AI-SUBMISSIONS.md` --references--> `aiLog()`  [INFERRED]
  docs/egm/2026-12-31-magpye-drift-report.md → sidequest/server/web-api.js
- `Summary` --references--> `aiDecide()`  [INFERRED]
  docs/egm/2026-12-31-magpye-drift-report.md → sidequest/server/web-api.js
- `tccn/README.md` --references--> `limit()`  [INFERRED]
  docs/egm/2026-12-31-tccn-drift-report.md → sidequest/server/web-api.js
- `tccn/README.md` --references--> `insights()`  [INFERRED]
  docs/egm/2026-12-31-tccn-drift-report.md → sidequest/server/web-api.js
- `sidequest/docs/PDF-IMPORT.md` --references--> `scanImage()`  [INFERRED]
  docs/egm/2026-12-31-magpye-drift-report.md → sidequest/server/web-api.js

## Import Cycles
- None detected.

## Communities (64 total, 4 thin omitted)

### Community 0 - "socStep"
Cohesion: 0.17
Nodes (15): cxAccounts(), cxApi(), cxProxy(), cxProxyFull(), cxVideoFile(), inR2(), liLittle(), liVideoPost() (+7 more)

### Community 1 - "web.mjs"
Cohesion: 0.10
Nodes (7): { chromium, devices }, env, errs, mail, R, require, srv

### Community 2 - "web-api.js"
Cohesion: 0.03
Nodes (75): AI_CATS, AI_TYPES, AN_KEEP_DAYS, AN_KINDS, AN_SITES, ARC_OPEN, AUTO_KINDS, CAP_TAGS (+67 more)

### Community 3 - "web-api.test.mjs"
Cohesion: 0.06
Nodes (22): ageFrom(), AI_PEND, CHAT_LIMITS, CHAT_MODEL, CHAT_OFF, chatPick(), chatWords(), extendPaid() (+14 more)

### Community 4 - "route"
Cohesion: 0.14
Nodes (38): archivePins(), camsList(), digestNow(), discApprove(), discList(), discOne(), discReview(), fail() (+30 more)

### Community 5 - "insightsSweep"
Cohesion: 0.19
Nodes (13): CLAUDE.md ("The sites", lines 38 to 41), Drift report: TCCN website, iPhone app and "The sites" (31 Dec 2026), How this was checked, sidequest/app-shell/README.md, tccn/README.md, daysTo(), fundLine(), fundList() (+5 more)

### Community 6 - "dob.mjs"
Cohesion: 0.07
Nodes (29): about(), addHave(), AN(), api(), area(), args, byArea, byKind (+21 more)

### Community 7 - "The Magpye Map: design drift report (31 Dec 2026)"
Cohesion: 0.25
Nodes (7): sidequest/docs/AI-SUBMISSIONS.md, sidequest/docs/PDF-IMPORT.md, sidequest/marketing/find-places/README.md, sidequest/marketing/omg-daily/README.md, Summary, The Magpye Map: design drift report (31 Dec 2026), stripJpegMeta()

### Community 8 - "chatNet"
Cohesion: 0.22
Nodes (8): 10:46 UTC check (a0dc676..4a139ac), 16a4b41..59156d7 (hourly review, 1 Jan 2027, 23:00), 4a139ac..4bd131c (hourly review, 1 Jan 2027, afternoon), 4bd131c..e406ff7 (hourly review, 1 Jan 2027, 15:00), Diff review, 1 Jan 2027 (00:46 UK hourly check), Diff review, 1 Jan 2027 (09:46 UTC hourly check), e406ff7..16a4b41 (hourly review, 1 Jan 2027, 16:00), chatNet()

### Community 9 - "subbrit.mjs"
Cohesion: 0.13
Nodes (18): api(), byBatch, COMMON, DATE, DRY, embed, have, HERE (+10 more)

### Community 10 - "inviteAccept"
Cohesion: 0.29
Nodes (10): authLink(), authVerify(), checkCode(), inviteAccept(), inviteDecline(), inviteFind(), inviteOpen(), invPage() (+2 more)

### Community 11 - "build.mjs"
Cohesion: 0.04
Nodes (38): a, app, ARTICLES, b, CAT, CHAT_CSS, CHAT_JS, CHAT_VER (+30 more)

### Community 12 - "Working with Steve (owner, The Cross Community Network CIC)"
Cohesion: 0.25
Nodes (7): Before every task, graphify, Hard rules, How much to do without asking, How to talk, The sites, Working with Steve (owner, The Cross Community Network CIC)

### Community 13 - "socStep"
Cohesion: 0.29
Nodes (12): camel(), capTags(), composio(), liText(), socFb(), socId(), socIg(), socLi() (+4 more)

### Community 14 - "limit"
Cohesion: 0.19
Nodes (34): authStart(), b64u(), cleanName(), contactMail(), countVisit(), declKey(), emailGate(), escHtml() (+26 more)

### Community 15 - "Daily discoveries (Steve, 23 Dec 2026)"
Cohesion: 0.29
Nodes (6): Daily discoveries (Steve, 23 Dec 2026), How it runs, Old villages (Steve, 28 Dec 2026), Rules the importer keeps, Underground places (Steve, 30 Dec 2026), WW1 & WW2 defences (Steve, 30 Dec 2026)

### Community 16 - "chat.js"
Cohesion: 0.37
Nodes (13): ask(), bubble(), buildCallBack(), draw(), dropRec(), hush(), listen(), open() (+5 more)

### Community 17 - "tccn/site/build.mjs"
Cohesion: 0.05
Nodes (97): CACHE, ccss, CHAT_DIR, cjs, css, DIST, FAQ, GROUPS (+89 more)

### Community 18 - "ugc-ads/build.mjs"
Cohesion: 0.17
Nodes (8): { ads }, args, fromAt, HERE, only, SLOTS, STORY, TAGS

### Community 19 - "tccn/site/deploy.mjs"
Cohesion: 0.18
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
Cohesion: 0.23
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
Cohesion: 0.22
Nodes (8): 30 questions people ask about what we do (1 Jan 2027), Done (1 Jan 2027), Drone and aerial (TCCN), Heritage and days out (The Magpye Map), Next steps (old list, kept for reference), Print, logos and video (TCCN), Roots and the CIC (TCCN), Websites and Google (TCCN)

### Community 36 - "readDoc"
Cohesion: 0.13
Nodes (33): addFreeDays(), addReceipt(), aiAccess(), aiAccessAdmin(), aiCodeFor(), aiLog(), aiPasses(), aiSecret() (+25 more)

### Community 37 - "payJob"
Cohesion: 0.29
Nodes (7): addrText(), mailTo(), money(), payJob(), remindOff(), remindToken(), sendReminder()

### Community 38 - "handleApi"
Cohesion: 0.29
Nodes (7): handleApi(), netOf(), gTok(), handleAcc(), setup(), setupSocial(), stripeCall()

### Community 39 - "sidequest/site/check.mjs"
Cohesion: 0.12
Nodes (13): { chromium }, DIST, dupUrls, hdrs, links, log(), outside, PIXEL (+5 more)

### Community 40 - "secSweep"
Cohesion: 0.24
Nodes (10): lastOnline(), owners(), remindSweep(), secCount(), secGuard(), secLocked(), secSelfCheck(), secSum() (+2 more)

### Community 41 - "deals.mjs"
Cohesion: 0.17
Nodes (8): api(), [cmd, file], db, deals, q(), SERVICES, SOURCES, STAGES

### Community 42 - "archiveArticles"
Cohesion: 0.22
Nodes (9): archiveArticles(), archiveOpen(), archivePreview(), cleanStory(), getFile(), hiddenAccess(), isPaidMember(), r2File() (+1 more)

### Community 43 - "Board review: TCCN and The Magpye Map (1 Jan 2027)"
Cohesion: 0.29
Nodes (6): 1. The vote, 2. Risks more than one member raised (most dangerous first), 3. Conditions (checklist), 4. Where the members disagree (kept on purpose), 5. The strongest version the board can see, Board review: TCCN and The Magpye Map (1 Jan 2027)

### Community 44 - "Board brief: TCCN and The Magpye Map, January 2027"
Cohesion: 0.29
Nodes (6): Board brief: TCCN and The Magpye Map, January 2027, Constraints, Open questions nobody has numbers for yet, The business, The current plan (founder/marketing.md, written 26 Dec 2026), Where things stand (facts)

### Community 45 - "Monopoly lens"
Cohesion: 0.33
Nodes (5): If FUND IF: the conditions, Monopoly lens, The questions I would ask the founder, What is strong, What would kill it (the top 3, most dangerous first)

### Community 47 - "Offers lens"
Cohesion: 0.33
Nodes (5): If FUND IF: the conditions, Offers lens, The questions I would ask the founder, What is strong, What would kill it (the top 3, most dangerous first)

### Community 48 - "2026-12-30-diff.md"
Cohesion: 0.20
Nodes (9): Review: 4200b9a (buddies video maker), Review: 4839e3f (Connections page), Review: archive stories take readers' details and photos (30 Dec 2026), Review: d5753d5 (map.html), Review: Find any town, postcode, grid reference or coordinates, Review: new map zoomed-out fix, Review: new street map (Leaflet), Review: street map for everyone, all discoveries shown (+1 more)

### Community 49 - "Product lens"
Cohesion: 0.33
Nodes (5): If FUND IF: the conditions, Product lens, The questions I would ask the founder, What is strong, What would kill it (the top 3, most dangerous first)

### Community 51 - "printing-logos-and-video-questions-answered.md"
Cohesion: 0.20
Nodes (9): Can you design my flyer, and what does it cost?, Do I own the videos and footage you film?, Does video help my website show up on Google?, How much do business cards cost, and what size is a UK card?, How much does a 1 to 3 minute business video cost?, How much does a logo cost for a small business?, How should I send my artwork for printing?, What is the minimum order for custom t-shirts? (+1 more)

### Community 52 - "websites-and-google-questions-answered.md"
Cohesion: 0.22
Nodes (8): Do I need a website, or is a Facebook or Instagram page enough?, Do I need a website, or is a Google Business Profile enough?, How long does local SEO take to work?, How many pages does a small business website need?, How much does a website cost for a small UK business?, What must a UK business website show by law?, Why is my business not showing on Google?, Will a website get me more customers?

### Community 53 - "socialSweep"
Cohesion: 0.33
Nodes (6): SOC_PLATS(), socCheck(), socialSweep(), socNextFree(), socNote(), socRetry()

### Community 54 - "logErr"
Cohesion: 0.11
Nodes (24): aiDecide(), aiNum(), aiParas(), chat(), chatKb(), chatSystem(), getJson(), inUK() (+16 more)

### Community 55 - "socialBack"
Cohesion: 0.36
Nodes (9): facebookPerson(), googlePerson(), oaBack(), oaGo(), oaKeys(), socialBack(), socialOn(), socialStart() (+1 more)

### Community 56 - "wigan-heritage-and-days-out-questions-answered.md"
Cohesion: 0.29
Nodes (6): Did Wigan really have a pier, and is it worth visiting?, Is Haigh Woodland Park free?, What are the most haunted places to visit in the North West?, What free days out are there near Wigan?, Where can I find old photos and the history of my street?, Why are Wigan people called "pie eaters"?

### Community 57 - "geoLookup"
Cohesion: 0.67
Nodes (3): geoFetch(), geoLookup(), geoNum()

### Community 58 - "fromSkiddle"
Cohesion: 0.60
Nodes (5): clean(), fromSkiddle(), fromTicketmaster(), httpsOnly(), isoDay()

### Community 59 - "drone-roof-check-questions-answered.md"
Cohesion: 0.40
Nodes (4): Can you fly over a conservation area or a listed building?, How much does a drone roof inspection cost?, Is a drone check cheaper and safer than ladders or scaffolding?, What happens if it's raining or too windy?

### Community 61 - "cic-and-surname-questions-answered.md"
Cohesion: 0.50
Nodes (3): Is a CIC "not for profit"? Where do the profits go?, What does my surname mean, and where does it come from?, What is a community interest company (CIC)?

### Community 62 - "anHit"
Cohesion: 0.50
Nodes (4): anClean(), anCount(), anHit(), anPrivate()

### Community 422 - "Project notes: PROJECTS.md"
Cohesion: 0.20
Nodes (9): In progress, Linda, AI presenter for TCCN (ON HOLD, Steve will come back to it), Magpye Map in VR (in progress, NOT live: Steve wants it fully built first), Next ideas (not started), Projects: what's built, what's waiting on you, what's next, Recently finished, Recently finished (VCFSE), Waiting on others (+1 more)

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `md5Hex()` connect `socStep` to `web-api.js`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Should `web.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.09523809523809523 - nodes in this community are weakly interconnected._
- **Why does `log()` connect `sidequest/site/check.mjs` to `chat.js`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Should `web-api.js` be split into smaller, more focused modules?**
  _Cohesion score 0.025974025974025976 - nodes in this community are weakly interconnected._
- **Why does `openCallBack()` connect `chat.js` to `sidequest/site/check.mjs`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Should `web-api.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.06451612903225806 - nodes in this community are weakly interconnected._
- **Should `route` be split into smaller, more focused modules?**
  _Cohesion score 0.13940256045519203 - nodes in this community are weakly interconnected._