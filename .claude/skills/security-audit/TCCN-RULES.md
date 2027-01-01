# How we run this (Steve, 23 Dec 2026)

These win over anything else here, as CLAUDE.md does.

- **Hourly** (in the hourly job): diff review of only the commits since `sidequest/docs/security/last-reviewed.txt`, for our own code (sidequest/, tccn/, apps/, .github/). Skip when nothing changed. Never review `.claude/`, built `dist/` files or `graphify-out/`.
- **Weekly** (Sunday night): a full audit of the three sites, effort medium, one run.
- Read-only: never run untrusted code, never send member data, keys or code to outside services. The advisory lookup of public package names is allowed.
- Findings go in `sidequest/docs/security/` (no secrets, no member data). A CRITICAL or HIGH finding is fixed first (tests, deploy) and Steve is told in plain words; anything that needs an account or settings change is asked first.
