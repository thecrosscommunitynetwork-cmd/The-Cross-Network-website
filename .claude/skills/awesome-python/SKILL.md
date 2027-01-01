---
name: awesome-python
description: "Pick Python libraries, frameworks and tools from vinta/awesome-python, a curated list. Use when a task involves Python and needs a recommendation — e.g. a web framework or API library, CMS or static site generator, scraping, email, ORM/database driver, auth, task queue, testing, data analysis or visualization, image/audio/video processing, CLI tools, AI/LLM agents — or asks 'what's a good Python package for X'."
---

# awesome-python

`references/awesome-python.md` is a snapshot of https://github.com/vinta/awesome-python
(commit 2364375), licensed CC BY 4.0 (see `LICENSE`; credit the list when reusing its text).
Each entry is a linked project with a one-line description.

## How to use

1. Don't read the whole file (~1,300 lines). List the categories with
   `grep -n '^### ' .claude/skills/awesome-python/references/awesome-python.md`,
   or search by keyword: `grep -n -i '<topic>' .claude/skills/awesome-python/references/awesome-python.md`.
2. Read only the matching category (`sed -n '<start>,<end>p' ...`).
3. Shortlist a few options and check each project's repo or PyPI page for recent releases
   before recommending it — this is a snapshot.

Categories most relevant to building a website: Web Frameworks, Web APIs, CMS, Static Site
Generators, Template Engines, Authentication, Admin Panels, Email, ORM, Database, Caching,
Search, Task Queues, Image Processing, Audio & Video Processing, Testing, Web Security.

## Updating

Replace `references/awesome-python.md` with the latest `README.md` from the upstream repo
and update the commit hash above.
