# The Cross Network website (TheCrossNetwork.co.uk)

The new TCCN site, rebuilt off Lovable as fast static pages served by one Cloudflare worker.

## Folders

- `content/journal/*.md`: journal posts (front matter: title, date, excerpt, cover image name, tag).
- `content/faqs.json`: questions and answers per service. The Q&A page and every service page use them.
- `content/legal/`: privacy and cookie pages. `*-lovable-original.html` are the old versions, kept for reference.
- `assets/from-lovable/`, `assets/from-github/`: every photo saved from the old Lovable site.
- `assets/portfolio/`: new portfolio photos (the tote bags). Any image added here appears as `/img/<file-name>.webp`.
- `site/`: the build (`build.mjs`, `lib.mjs`, `pages-*.mjs`, `style.css`, `app.js`), checks and deploy.

Images are only scaled down and have their metadata (including any GPS location) removed. They are never cropped.

## Build, check, deploy

```
node tccn/site/build.mjs
DRY_RUN=1 node tccn/site/deploy.mjs
node tccn/site/check.mjs          # ~535 checks: links, SEO tags, redirects, forms, gallery, Q&A, phone widths
node tccn/site/serve.mjs 8788     # look at it locally on http://localhost:8788
```

Deploy to the test address (a preview branch, not live):

```
NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node tccn/site/deploy.mjs
```

`PAGES_PROJECT` and `PAGES_BRANCH` choose where it goes (defaults: `wigan-side-quest`, `tccn-preview`,
giving https://tccn-preview.wigan-side-quest.pages.dev). Every address except thecrossnetwork.co.uk is sent
`noindex`, so the test copy never competes with the real site on Google.

## Going live (later)

1. Done (9 Dec 2026): the Cloudflare Pages project `thecrossnetwork` exists (https://thecrossnetwork.pages.dev).
2. Deploy the live site with `PAGES_PROJECT=thecrossnetwork PAGES_BRANCH=main`.
3. Move the domain's DNS to Cloudflare and add thecrossnetwork.co.uk as the project's custom domain.

Old Lovable addresses (`/blog`, `/services`, `/inspections`, `/funding` and so on) redirect to their new pages,
and the journal posts keep their exact old addresses, so existing links and search results carry on working.

## Payments and HOLD (run from the Magpye Map admin)

The site has no server of its own: everything it saves goes through the Magpye Map API (`https://themagpyemap.co.uk/api/...`),
which only accepts calls from the addresses in `TCCN_ORIGIN` (`sidequest/server/web-api.js`). It uses:

- `/api/tccn/status` on every page (payments and HOLD, below)
- `/api/hit` (visit statistics) and `/api/tccn/suggest` (the suggestions form)
- `/api/list/join` (the footer newsletter form, double opt-in)
- the "Join our network" pop-up: join, email code check and network sign-in, which collect a first name, surname, email,
  an over-16 tick and a marketing choice (`tccn/site/app.js`)
- the network switch list and published customer reviews (`app.js`)
- `/api/tccn/lead`, the "What do you need?" enquiry page (`tccn/site/start.js`), which sends a thank-you email and
  optional follow-ups on day 2 and day 7

Changing the Magpye Map API, `TCCN_ORIGIN` or this site's security header can break enquiries and joining.

On every page it reads `https://themagpyemap.co.uk/api/tccn/status`,
which the team sets in the Magpye Map admin (Dashboard):

- **HOLD**: shows a "we're very busy" notice on every page and hides the card payment buttons. The contact
  form, WhatsApp and email keep working.
- **Stripe Payment Link** for the surname certificate: the "Pay now" button only appears once one is saved.
  It opens the link with `client_reference_id=jcert-<surname>-<time>`.

When Stripe reports a paid checkout (`checkout.session.completed` to `https://themagpyemap.co.uk/api/stripe/webhook`),
the Magpye Map saves a **PAID JOB** (admin Dashboard), puts a red marker on the member with the same email, and emails
`info@thecrossnetwork.co.uk` (change with the `JOBS_EMAIL` setting). It needs `STRIPE_WEBHOOK_SECRET` set on the
Cloudflare Pages project.

## Insights: website statistics, suggestions and research registers

Staff open **Insights** from the bottom of the Magpye Map Dashboard (`/#insights`).

- **Statistics** for both sites are counted by our own server (`POST /api/hit`, read by staff at `GET /api/insights`).
  Only totals are kept: pages, visits, country and region, referring site, device type, searches, searches with
  no results, and actions such as enquiries or joins. No cookies, no IP addresses and no identifiers. A search that
  looks like an email or phone number is dropped. Totals older than 400 days are deleted.
- Visitors can turn statistics off on the privacy page (`data-nostats`). Do Not Track and Global Privacy Control also turn them off.
- **Community suggestions** come from the form on `/contact#ideas` (`POST /api/tccn/suggest`, stored in `need/`, staff only).
- **Research registers** (`intel/`, staff only): organisations, funding, heritage, planning, market, industry and outcomes.
  Each can be downloaded as a CSV for Excel or Airtable.
