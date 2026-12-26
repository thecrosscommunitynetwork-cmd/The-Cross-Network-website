# Website server: sign-in, data and finance

## Website sign-in and data (live)

The website (themagpyemap.co.uk) runs the same app as Claude, with its own sign-in and database:

| File | What it does |
|---|---|
| `schema-web.sql` | D1 tables: `users` (email only, no passwords), `sessions` (hashed), `login_codes` (hashed 6-digit code and one-tap link, 15 minutes, 5 tries), `docs` (the app's data), `files` (photos), `rate_limits`. |
| `web-api.js` | `/api/auth/start`, `/api/auth/verify`, `/api/auth/link`, `/api/auth/logout`, `/api/me`, `/api/sync`, `/api/doc` (PUT/DELETE), `/api/file`. Access rules match the ones the app declares in Claude. |
| `../site/web-db.js` | Loaded only on the website. Gives the app the same `db`, `user` and `assets` calls it has in Claude, and the email sign-in form. |
| `web-api.test.mjs` | Tests: sign-in, wrong codes, link reuse, rate limits, other-site requests, access rules, sync, moderators, uploads, sign out. |

Cloudflare setup (project `wigan-side-quest`): D1 database `magpye-map` bound as `DB`; plain variables `SITE_URL`, `MAIL_FROM`; secrets `RESEND_API_KEY` (sends sign-in emails) and `OWNER_EMAILS` (comma-separated main admins). Without `RESEND_API_KEY`, sign-in says it isn't switched on yet.

Security: sessions are HttpOnly, Secure, SameSite=Lax cookies; only hashes of codes, links and session IDs are stored; every change needs a same-site header; sign-in emails, writes and uploads are rate limited.

Browser test of the whole flow: `node sidequest/site/build.mjs && DRY_RUN=1 node sidequest/site/deploy.mjs && node sidequest/tests/web.mjs`.

# Finance server (stage 1)

Stage 1 of `../docs/payments-finance-plan.md`. It's built and tested, but **not deployed**: nothing has been created in Cloudflare or Stripe yet.

| File | What it does |
|---|---|
| `schema.sql` | Tables for Cloudflare D1 (SQLite): `transactions`, `suppliers`, `stripe_events`, `audit_log`. Triggers stop transactions and the audit log from being edited or deleted. |
| `ledger.js` | Records income and expenses (gross, fee and net in pence), corrects by reversal, adds suppliers, builds monthly, calendar-year and April-to-March reports, exports CSV safely, and returns the audit trail. |
| `stripe.js` | Checks Stripe webhook signatures with Web Crypto and processes each event once. It turns paid invoices, one-off payments and refunds into ledger entries. |
| `d1-local.mjs` | A local stand-in for D1 using Node's built-in SQLite, for tests and trials. |
| `ledger.test.mjs` | Tests for all of the above. |

Run the tests with `node --test sidequest/server/ledger.test.mjs` (Node 22). There are no npm dependencies.

**Rules the code enforces**
- Money is whole pence.
- Net always equals gross minus fees.
- A Stripe reference is recorded once per kind.
- Corrections are new rows dated the same day as the original.
- Every entry writes an audit row in the same transaction.
- No card details are ever stored.

**Next (stage 2)**
- Wire `handleEvent` to a `/api/stripe/webhook` route in the Worker, with the webhook secret stored as a Worker secret.
- Implement `deps.fees()` by fetching the charge's balance transaction from Stripe.
- The D1 database `magpye-map` now exists and already has these tables.

## Google and Facebook sign-in

Optional extra ways in, beside the email code. Each button shows only when its two settings exist in the Cloudflare project (as secrets, never in git):

- Google: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`. Return address: `https://themagpyemap.co.uk/api/auth/google/callback`
- Facebook: `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`. Return address: `https://themagpyemap.co.uk/api/auth/facebook/callback`

Accounts are matched by email address, so members keep one account, one line in the members list and the same messages however they sign in. Staff accounts use the email code, except with Google when Google runs that mailbox. The buttons are hidden inside other apps' built-in browsers and in the phone app.
