# Graph Report - The-Cross-Network-website  (2026-12-30)

## Corpus Check
- 292 files · ~465,032 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 59 file(s) not represented in the graph (top: (none) 20, .done 8, .gz 8)

## Summary
- 204 nodes · 307 edges · 20 communities (19 shown, 1 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 20 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e3e07eac`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- leaflet.js
- m
- F
- be
- sidequest/site/deploy.mjs
- p
- e
- i
- bi
- oi
- Jt
- web.mjs
- 2026-12-30-diff.md
- Magpye site build: build.mjs + node:crypto
- loreHtml
- Magpye site build: build.mjs
- Magpye site build: build.mjs (2)
- Project notes: PROJECTS.md
- Magpye site build: build.mjs (3)

## God Nodes (most connected - your core abstractions)
1. `esc()` - 10 edges
2. `e()` - 9 edges
3. `p()` - 9 edges
4. `m()` - 9 edges
5. `F()` - 8 edges
6. `Projects: what's built, what's waiting on you, what's next` - 8 edges
7. `k()` - 7 edges
8. `ke()` - 6 edges
9. `d()` - 6 edges
10. `bi()` - 6 edges

## Surprising Connections (you probably didn't know these)
- `e()` --indirect_call--> `u()`  [INFERRED]
  site/vendor/leaflet/leaflet.js → site/vendor/leaflet/leaflet.js  _Bridges community 8 → community 6_
- `F()` --indirect_call--> `e()`  [INFERRED]
  site/vendor/leaflet/leaflet.js → site/vendor/leaflet/leaflet.js  _Bridges community 2 → community 6_
- `p()` --indirect_call--> `e()`  [INFERRED]
  site/vendor/leaflet/leaflet.js → site/vendor/leaflet/leaflet.js  _Bridges community 6 → community 5_
- `te()` --indirect_call--> `O()`  [INFERRED]
  site/vendor/leaflet/leaflet.js → site/vendor/leaflet/leaflet.js  _Bridges community 10 → community 3_
- `loreHtml()` --calls--> `esc()`  [EXTRACTED]
  site/build.mjs → site/build.mjs  _Bridges community 118 → community 123_

## Import Cycles
- None detected.

## Communities (20 total, 1 thin omitted)

### Community 0 - "leaflet.js"
Cohesion: 0.08
Nodes (4): a(), Ci(), l(), x()

### Community 1 - "m"
Cohesion: 0.24
Nodes (11): at(), d(), ht(), Li(), m(), v(), ve(), W() (+3 more)

### Community 2 - "F"
Cohesion: 0.24
Nodes (11): F(), G(), h(), j(), k(), ke(), me(), Oe() (+3 more)

### Community 3 - "be"
Cohesion: 0.33
Nodes (6): Ae(), be(), Ie(), Le(), O(), Re()

### Community 4 - "sidequest/site/deploy.mjs"
Cohesion: 0.12
Nodes (12): ALIAS, API, ARTICLES, DIST, fd, files, H, HERE (+4 more)

### Community 5 - "p"
Cohesion: 0.33
Nodes (6): De(), ei(), ii(), p(), pe(), ri()

### Community 6 - "e"
Cohesion: 0.40
Nodes (5): c(), e(), hi(), q(), Qe()

### Community 7 - "i"
Cohesion: 0.50
Nodes (5): i(), Mi(), ne(), e(), zi()

### Community 8 - "bi"
Cohesion: 0.50
Nodes (4): bi(), Pi(), Ti(), u()

### Community 9 - "oi"
Cohesion: 0.67
Nodes (4): Je(), ni(), oi(), si()

### Community 10 - "Jt"
Cohesion: 0.50
Nodes (4): Jt(), Qt(), $t(), te()

### Community 30 - "web.mjs"
Cohesion: 0.08
Nodes (11): {chromium}, fs, MOCK, R, { chromium }, env, errs, mail (+3 more)

### Community 48 - "2026-12-30-diff.md"
Cohesion: 0.40
Nodes (4): Review: 4200b9a (buddies video maker), Review: 4839e3f (Connections page), Review: d5753d5 (map.html), Review: new street map (Leaflet)

### Community 99 - "Magpye site build: build.mjs + node:crypto"
Cohesion: 0.05
Nodes (33): a, app, ARTICLES, b, CAT, { chromium }, COL_PIC, COL_SLUG (+25 more)

### Community 118 - "loreHtml"
Cohesion: 0.67
Nodes (3): loreHtml(), loreLine(), loreOf()

### Community 123 - "Magpye site build: build.mjs"
Cohesion: 0.38
Nodes (7): bg(), credit(), esc(), md(), mdRaw(), related(), tile()

### Community 406 - "Magpye site build: build.mjs (2)"
Cohesion: 0.29
Nodes (7): chips(), colsOf(), placeLd(), recRows(), slug(), sSlug(), tagSlug()

### Community 422 - "Project notes: PROJECTS.md"
Cohesion: 0.20
Nodes (9): In progress, Linda, AI presenter for TCCN (ON HOLD, Steve will come back to it), Magpye Map in VR (in progress, NOT live: Steve wants it fully built first), Next ideas (not started), Projects: what's built, what's waiting on you, what's next, Recently finished, Recently finished (VCFSE), Waiting on others (+1 more)

### Community 432 - "Magpye site build: build.mjs (3)"
Cohesion: 0.40
Nodes (5): fitDesc(), fitTitle(), head(), ld(), page()

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `d()` connect `m` to `leaflet.js`, `Magpye site build: build.mjs + node:crypto`, `i`?**
  _High betweenness centrality (0.320) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `e()` (e.g. with `u()` and `F()`) actually correct?**
  _`e()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `leaflet.js` be split into smaller, more focused modules?**
  _Cohesion score 0.08307692307692308 - nodes in this community are weakly interconnected._
- **Why does `v()` connect `m` to `leaflet.js`, `web.mjs`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `F()` (e.g. with `e()` and `flow.js`) actually correct?**
  _`F()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `sidequest/site/deploy.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `F()` connect `F` to `leaflet.js`, `m`, `p`, `e`, `web.mjs`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._