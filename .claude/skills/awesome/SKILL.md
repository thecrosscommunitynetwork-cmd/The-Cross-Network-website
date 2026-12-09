---
name: awesome
description: "Find curated, community-vetted resources (libraries, tools, tutorials, design assets, guides) by looking them up in sindresorhus/awesome, the list of 'awesome' lists. Use when the task needs a recommendation or starting point for a technology, topic or tool — e.g. 'what's a good library for X', 'find resources on accessibility', 'tools for static sites', 'icons/fonts/design inspiration' — before searching the web from memory."
---

# Awesome (list of curated lists)

`references/awesome-list.md` is a snapshot of https://github.com/sindresorhus/awesome
(commit bc98e51, CC0 1.0 — see `LICENSE`). Each entry links to a topic-specific
"awesome" list on GitHub; those lists hold the actual resources.

## How to use

1. Find the right section — don't read the whole file (~870 lines). List the sections with
   `grep -n '^## ' .claude/skills/awesome/references/awesome-list.md`, or search by keyword:
   `grep -n -i '<topic>' .claude/skills/awesome/references/awesome-list.md`.
2. Read only the matching lines/section (e.g. `sed -n '<start>,<end>p' ...`).
3. Open the linked sub-list (fetch its GitHub README) to pick concrete resources, and
   cite the list you got them from.

Sections most relevant to this website: Front-End Development (CSS, accessibility,
web performance, static site generators, design systems), Content Management Systems,
Media (fonts, icons, images, video), Business and Work (nonprofit / community tools),
Health and Social Science, Events, Learn.

## Updating

Replace `references/awesome-list.md` with the latest `readme.md` from the upstream repo
and update the commit hash above.
