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
- This needs a Stripe test account and your OK to create the D1 database.
