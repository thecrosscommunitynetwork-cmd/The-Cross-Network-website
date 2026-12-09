---
name: awesome-selfhosted
description: "Find free, self-hostable software (web apps and network services) from the awesome-selfhosted list. Use when the task needs a self-hosted or open-source alternative to a SaaS product — e.g. a CMS, blog, forum/community platform, event or booking system, newsletter/mailing list, donations or CRM, analytics, status page, file sharing, wiki, video conferencing, or static site generator — or asks 'what can we run ourselves for X'."
---

# awesome-selfhosted

`references/awesome-selfhosted.md` is a snapshot of
https://github.com/awesome-selfhosted/awesome-selfhosted (commit 3ef3ea2), licensed
CC-BY-SA 3.0 (see `LICENSE`; credit the list when reusing its text). Every entry is Free
Software, listed as: name, description, links, `License` and `Language`.
`references/non-free.md` lists self-hostable software that is not Free Software; only use it
when the user accepts proprietary software.

## How to use

1. Don't read the whole file (~2,400 lines). List the categories with
   `grep -n '^### ' .claude/skills/awesome-selfhosted/references/awesome-selfhosted.md`,
   or search by keyword: `grep -n -i '<topic>' .claude/skills/awesome-selfhosted/references/awesome-selfhosted.md`.
2. Read only the matching category (`sed -n '<start>,<end>p' ...`).
3. Shortlist a few options, noting each one's license and language/stack. Entries marked
   `⚠` depend on a proprietary service; `Anti-features` near the end of the file explains
   the markers. Check the project's repo for recent activity before recommending it —
   this is a snapshot.

Categories most relevant to a community network website: Content Management Systems
(CMS), Blogging Platforms, Static Site Generators, Communication - Social Networks and
Forums, Communication - Email - Mailing Lists and Newsletters, Polls and Events,
Booking and Scheduling, Conference Management, Customer Relationship Management (CRM),
Money, Budgeting & Management, Analytics, Media Streaming, Photo Galleries, Wikis,
URL Shorteners, Monitoring & Status Pages.

## Updating

Replace both files in `references/` with the latest `README.md` and `non-free.md` from the
upstream repo and update the commit hash above.
