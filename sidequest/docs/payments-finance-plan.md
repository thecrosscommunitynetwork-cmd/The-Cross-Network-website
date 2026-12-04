# Membership, payments and finance module: technical plan

For The Cross Community Network CIC · Wigan Side Quest · December 2026
Status: **plan only. No existing code has been changed for this module.**

## 1. What exists today

| Part | What it is | Where |
|---|---|---|
| The app | One HTML file. No framework, no build step, no npm packages. | `sidequest/map.html` |
| Hosted app | That file published as a Claude artifact. It uses Claude's built-in database (`db`), file uploads (`assets`) and sign-in (`user`). | claude.ai artifact |
| Public website | Static pages built from the app's data. | `sidequest/site/build.mjs` → `dist/` |
| Website server | A Cloudflare Worker that serves the built files. Today it only answers GET requests and has no storage. | `sidequest/site/deploy.mjs` → `_worker.js` |
| Tests | Playwright tests for the app (252 checks) and checks for the website (135 checks). | `sidequest/tests/`, `site/check.mjs` |

### Sign-in and roles today
- Anyone who opens the hosted app is signed in with their Claude account. The app gets a stable user ID, but no Google, Apple or Facebook login.
- Joining free stores a first name, email and age group in `prof/{id}`. Only the main admin (the artifact owner) can read that.
- Moderators and admins are people with edit access to the artifact. Database rules use the levels view, interact, admin and owner.
- Membership is a flag in `memb/{id}` that an admin switches on after payment. Stripe Payment Links go into the Membership page.

### Limits that shape the design
1. **The artifact can't run server code or receive webhooks.** Stripe secret keys can't go in it, and Stripe can't call it.
2. **The Claude artifact database can't be reached from outside claude.ai.** A Cloudflare Worker can't write `memb/{id}` directly.
3. **The website has no accounts and no database.**
4. Card details never touch our code. Stripe Checkout and the Customer Portal take payment on Stripe's own pages.

So "secure server-side Stripe integration" needs a small backend. The cheapest choice that reuses the existing stack is the **Cloudflare Worker we already deploy**, plus **Cloudflare D1**, Cloudflare's SQLite database. That means no new hosting provider, no framework and no npm runtime dependencies. Stripe is called with `fetch`, and webhook signatures are checked with the built-in Web Crypto.

## 2. Architecture

```
 Phone / browser
   │  sign in (email magic link; Google/Apple later)
   ▼
 Cloudflare Worker  (existing deploy, new /api/* routes)
   ├─ /api/auth/*        sessions in D1, HttpOnly cookie
   ├─ /api/checkout      creates Stripe Checkout Session (subscription / one-off / donation)
   ├─ /api/portal        creates Stripe Customer Portal session
   ├─ /api/me            membership status, reference, renewal date, payment history
   ├─ /api/stripe/webhook  verified, idempotent event processing
   ├─ /api/admin/*       finance ledger, expenses, suppliers, reports, CSV (role-checked)
   └─ /api/link-claude   one-time code that links a Claude app user to a member
   ▼
 Cloudflare D1 (SQLite)  ── nightly export to R2 (backups)
   ▲
 Stripe (Checkout, Billing, Customer Portal, webhooks)
```

**Linking the Claude app.** Members pay on the website and get a short link code. In the hosted app they type that code. An admin-side check then confirms the code with `/api/link-claude` and switches on `memb/{id}`. Until the app moves fully to the website, this is the bridge: one manual confirm, no secrets in the artifact.

**Longer term.** The website becomes the main app, with real social sign-in through the same Worker. The artifact stays as the admin and moderation tool or is retired. That is a separate decision for you.

## 3. Modules (each its own file under `sidequest/server/`)

| Module | Job |
|---|---|
| `stripe.js` | Small `fetch` wrapper for Stripe: Checkout Sessions, Customer Portal sessions, refunds, retrieving a charge's balance transaction (for fees). It also does webhook signature checks with Web Crypto: HMAC-SHA256, constant-time compare, and a 5-minute tolerance. |
| `auth.js` | Email magic-link sign-in, sessions and roles (`member`, `moderator`, `finance`, `owner`). Google, Apple and Facebook OAuth can be added here later without touching other modules. |
| `members.js` | Membership references (`WSQ-2026-000123`), tiers, status, renewal dates, and access checks for paid content. |
| `ledger.js` | The append-only transaction ledger. It writes every entry and blocks updates and deletes; corrections go in as reversing entries. |
| `finance.js` | Expenses, suppliers, categories, monthly and annual reports, and CSV export. |
| `audit.js` | Admin action log: who, what, before and after, when. |
| `export/` | Accounting adapters. `csv.js` comes first; `xero.js` later implements the same interface (`pushInvoice`, `pushPayment`, `pushBankTransaction`). |

## 4. Database (D1) tables

- `users` (id, email, first_name, email_verified_at, role, created_at, claude_uid NULL)
- `sessions` (id hash, user_id, expires_at)
- `tiers` (id, name, stripe_price_month, stripe_price_year, perks JSON, active)
- `members` (user_id, ref UNIQUE, tier_id, status [active|past_due|cancelled|incomplete], stripe_customer_id, stripe_subscription_id, current_period_end, cancel_at_period_end)
- `stripe_events` (event_id PRIMARY KEY, type, received_at, processed_at, result): this table is what makes webhook processing idempotent.
- `transactions` (id, occurred_at, kind [membership|donation|fundraising|service|refund|fee|expense|other], direction [in|out], gross_pence, fee_pence, net_pence, currency, stripe_ref UNIQUE NULL, source_event_id, user_id NULL, supplier_id NULL, description, category, reverses_id NULL, created_by, created_at)
  - Triggers stop any `UPDATE` or `DELETE`, so the history can't change.
  - `UNIQUE(stripe_ref, kind)` stops duplicate entries.
- `suppliers` (id, name, contact, notes, created_at)
- `audit_log` (id, actor_id, action, entity, entity_id, before JSON, after JSON, at, ip_hash), append-only like `transactions`
- `link_codes` (code hash, user_id, expires_at, used_at)

Money is stored as whole pence (integers). Card data is never stored. The only Stripe values we keep are its IDs (customer, subscription, payment_intent, charge and balance_transaction).

## 5. Stripe flows

| Need | How |
|---|---|
| Monthly and annual subscriptions, several tiers | Stripe Products and Prices per tier, then Checkout with `mode=subscription` |
| One-off payments and donations | Checkout with `mode=payment`. Donations can use a custom amount (`custom_unit_amount`). |
| Automatic renewals | Stripe Billing. `invoice.paid` extends `current_period_end`. |
| Failed payments | Stripe Smart Retries and dunning emails. `invoice.payment_failed` sets `past_due` and access is kept for a grace period you choose (e.g. 7 days). `customer.subscription.deleted` sets `cancelled`. |
| Refunds | An admin starts a refund from the finance screen, which calls the Stripe refund API. `charge.refunded` then writes a reversing ledger entry. |
| Cancellations and card changes | Stripe Customer Portal, opened through `/api/portal` |

Webhook events handled:
- `checkout.session.completed`
- `invoice.paid`
- `invoice.payment_failed`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `charge.refunded`
- `charge.dispute.created`

For each event:
1. Verify the signature.
2. `INSERT OR IGNORE` the event into `stripe_events`. If it was already there, return 200 and stop.
3. Handle the event in one D1 batch: the ledger rows, then the member update.
4. Mark the event processed.

Fees and net amounts come from the charge's `balance_transaction`, so gross, fee and net are stored separately.

## 6. Finance screens (admin, role `finance` or `owner`)

- **Dashboard**: income this month and year by type (membership, donations, fundraising, website and creative services), expenses, net.
- **Ledger**: every transaction, with filters and links to the Stripe dashboard. Read-only; you can only add a correction.
- **Add expense or manual income** (e.g. cash or bank transfer for a service job), with a supplier and a receipt note.
- **Suppliers**.
- **Refunds list**.
- **Reports**: month and year, with a CSV export of the ledger, income by type, expenses by category and a members list (owner only, emails masked unless the owner reveals them).

## 7. Security

- The Stripe secret key and webhook secret are Worker secrets (`wrangler secret put` or the dashboard), never in the repo or the page.
- Admin routes check the role on the server for every request. Being an artifact editor does not give finance access.
- Cookies are HttpOnly, Secure and SameSite=Lax. State-changing routes have CSRF protection. Login and checkout are rate-limited.
- Backups: a nightly Cron Trigger exports D1 to an R2 bucket and keeps 30 days. D1 Time Travel gives 30-day point-in-time restore on top of that.
- GDPR: personal data stays in D1 (EU jurisdiction set when the database is created). There is a data-export and erasure route for the owner. Ledger rows keep money records for HMRC (6 years) with personal fields cleared when someone is erased.

## 8. Build order

1. **D1, ledger, audit and CSV**: the audit trail works first, even for manual entries. Tests use Miniflare or a local SQLite double.
2. **Stripe Checkout, webhook and idempotency**, tested in Stripe test mode with the Stripe CLI.
3. **Member accounts**: magic-link login, references, `/api/me`, the paid-content gate on the website, and the Customer Portal.
4. **Finance screens and reports**.
5. **Bridge to the Claude app**: a link code and a "verified member" switch.
6. **Later**: Xero adapter, and Google, Apple and Facebook sign-in.

Each stage ships behind its own route, leaves the current app working, and adds tests to the existing suites.

## 9. What I need from you before stage 2

1. A Stripe account in test mode. You add the keys yourself as Worker secrets; never paste them in chat.
2. Tier names and prices (monthly and annual), and the grace period after a failed payment.
3. Whether the website should become the main app, with its own sign-in, or stay a companion to the Claude app.
4. Your accountant's preferred CSV layout, or Xero's import format if you'll move to Xero.
5. Permission to add a D1 database and an R2 bucket to the Cloudflare account. Both have free tiers.
