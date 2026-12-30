# Graph Report - The-Cross-Network-website  (2026-12-30)

## Corpus Check
- 292 files · ~465,171 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 59 file(s) not represented in the graph (top: (none) 20, .done 8, .gz 8)

## Summary
- 24 nodes · 21 edges · 4 communities (3 shown, 1 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0835b4fc`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Recently finished (VCFSE)
- flow.js
- 2026-12-30-diff.md
- Project notes: PROJECTS.md

## God Nodes (most connected - your core abstractions)
1. `Projects: what's built, what's waiting on you, what's next` - 8 edges
2. `Recently finished (VCFSE)` - 2 edges
3. `{chromium}` - 1 edges
4. `fs` - 1 edges
5. `MOCK` - 1 edges
6. `R` - 1 edges
7. `Review: d5753d5 (map.html)` - 1 edges
8. `Review: 4200b9a (buddies video maker)` - 1 edges
9. `Review: 4839e3f (Connections page)` - 1 edges
10. `Review: new street map (Leaflet)` - 1 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Import Cycles
- None detected.

## Communities (4 total, 1 thin omitted)

### Community 30 - "flow.js"
Cohesion: 0.25
Nodes (4): {chromium}, fs, MOCK, R

### Community 48 - "2026-12-30-diff.md"
Cohesion: 0.33
Nodes (5): Review: 4200b9a (buddies video maker), Review: 4839e3f (Connections page), Review: d5753d5 (map.html), Review: new map zoomed-out fix, Review: new street map (Leaflet)

### Community 422 - "Project notes: PROJECTS.md"
Cohesion: 0.25
Nodes (7): In progress, Magpye Map in VR (in progress, NOT live: Steve wants it fully built first), Next ideas (not started), Projects: what's built, what's waiting on you, what's next, Recently finished, Waiting on others, Waiting on you

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Projects: what's built, what's waiting on you, what's next` connect `Project notes: PROJECTS.md` to `Recently finished (VCFSE)`?**
  _High betweenness centrality (0.138) - this node is a cross-community bridge._
- **Why does `Recently finished (VCFSE)` connect `Recently finished (VCFSE)` to `Project notes: PROJECTS.md`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._