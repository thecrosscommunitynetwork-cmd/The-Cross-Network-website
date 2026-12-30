# Graph Report - The-Cross-Network-website  (2026-12-30)

## Corpus Check
- 292 files · ~466,006 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 59 file(s) not represented in the graph (top: (none) 20, .done 8, .gz 8)

## Summary
- 60 nodes · 59 edges · 5 communities
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7aa1cd79`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- web.mjs
- check.mjs
- flow.js
- 2026-12-30-diff.md
- Project notes: PROJECTS.md

## God Nodes (most connected - your core abstractions)
1. `Projects: what's built, what's waiting on you, what's next` - 8 edges
2. `Recently finished (VCFSE)` - 2 edges
3. `require` - 1 edges
4. `{ chromium }` - 1 edges
5. `env` - 1 edges
6. `mail` - 1 edges
7. `srv` - 1 edges
8. `R` - 1 edges
9. `errs` - 1 edges
10. `Review: d5753d5 (map.html)` - 1 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Import Cycles
- None detected.

## Communities (5 total, 0 thin omitted)

### Community 0 - "web.mjs"
Cohesion: 0.12
Nodes (7): { chromium }, env, errs, mail, R, require, srv

### Community 1 - "check.mjs"
Cohesion: 0.12
Nodes (12): { chromium }, DIST, dupUrls, hdrs, links, outside, PIXEL, R (+4 more)

### Community 30 - "flow.js"
Cohesion: 0.25
Nodes (4): {chromium}, fs, MOCK, R

### Community 48 - "2026-12-30-diff.md"
Cohesion: 0.25
Nodes (7): Review: 4200b9a (buddies video maker), Review: 4839e3f (Connections page), Review: archive stories take readers' details and photos (30 Dec 2026), Review: d5753d5 (map.html), Review: new map zoomed-out fix, Review: new street map (Leaflet), Review: street map for everyone, all discoveries shown

### Community 422 - "Project notes: PROJECTS.md"
Cohesion: 0.20
Nodes (9): In progress, Linda, AI presenter for TCCN (ON HOLD, Steve will come back to it), Magpye Map in VR (in progress, NOT live: Steve wants it fully built first), Next ideas (not started), Projects: what's built, what's waiting on you, what's next, Recently finished, Recently finished (VCFSE), Waiting on others (+1 more)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Should `web.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._
- **Should `check.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._