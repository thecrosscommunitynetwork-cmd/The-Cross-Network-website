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
node tccn/site/check.mjs          # ~300 checks: links, SEO tags, redirects, forms, gallery, Q&A, phone widths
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

1. Create a Cloudflare Pages project for the site (for example `thecrossnetwork`).
2. Deploy with `PAGES_PROJECT=thecrossnetwork PAGES_BRANCH=main`.
3. Move the domain's DNS to Cloudflare and add thecrossnetwork.co.uk as the project's custom domain.

Old Lovable addresses (`/blog`, `/services`, `/inspections`, `/funding` and so on) redirect to their new pages,
and the journal posts keep their exact old addresses, so existing links and search results carry on working.

## Payments and HOLD (run from the Magpye Map admin)

The site has no backend of its own. On every page it reads `https://themagpyemap.co.uk/api/tccn/status`,
which the team sets in the Magpye Map admin (Dashboard):

- **HOLD**: shows a "we're very busy" notice on every page and hides the card payment buttons. The contact
  form, WhatsApp and email keep working.
- **Stripe Payment Link** for the surname certificate: the "Pay now" button only appears once one is saved.
  It opens the link with `client_reference_id=jcert-<surname>-<time>`.

When Stripe reports a paid checkout (`checkout.session.completed` to `https://themagpyemap.co.uk/api/stripe/webhook`),
the Magpye Map saves a **PAID JOB** (admin Dashboard), puts a red marker on the member with the same email, and emails
`info@thecrossnetwork.com` (change with the `JOBS_EMAIL` setting). It needs `STRIPE_WEBHOOK_SECRET` set on the
Cloudflare Pages project.
