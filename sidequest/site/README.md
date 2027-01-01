# The Magpye Map website (Cloudflare Pages)

`build.mjs` turns the app (`sidequest/map.html`) into a public website in `dist/`. `check.mjs` tests the result.

```
SITE_URL=https://themagpyemap.co.uk node sidequest/site/build.mjs
node sidequest/site/check.mjs
```

Set `SITE_URL` to the site's real address before building. Every canonical link, the sitemap and the structured data use it.

## What the build adds

**Search engines (SEO):**
- a title, description, canonical link and social sharing tags on every page
- `sitemap.xml` and `robots.txt`
- a plain HTML page for each place (`/places/<name>/`), the heritage stories (`/stories/`), the questions and answers (`/faq/`), about and privacy

**AI assistants (GEO):**
- `llms.txt`: a short, factual summary with links
- schema.org structured data for the organisation, website, web app, each place (with address and coordinates) and each story
- pages readable without JavaScript

**Answer engines (AEO):**
- `/faq/`, with FAQPage structured data. Each answer is written in one or two plain sentences that can be quoted on its own.

**Privacy and security:**
- The font is served from the site, not Google Fonts.
- The map is drawn from data built into the page, so the site makes **no requests to other sites** and sets no cookies.
- `_headers` sets a strict Content Security Policy, HSTS and a Permissions-Policy that allows location for this site only.

The site also has a web app manifest and icons, so people can add it to their home screen.

## Live site

https://themagpyemap.co.uk (Cloudflare Pages project `wigan-side-quest`, also at https://wigan-side-quest.pages.dev). DNS for the domain is on Cloudflare; the domain is registered with IONOS.

## Deploying

The easiest way to redeploy is `deploy.mjs`. It packs every file into one Pages `_worker.js`, so it needs only the API token:
```
node sidequest/site/build.mjs
CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… node sidequest/site/deploy.mjs
```
In a Claude cloud session, the token is saved as a network secret, so run it with `NODE_USE_ENV_PROXY=1 CLOUDFLARE_API_TOKEN=proxy-injected`.

### Other ways

**With Wrangler:**
1. Install Wrangler.
2. Get a Cloudflare API token with the "Cloudflare Pages: Edit" permission, and note your account ID.
3. Run:
   ```
   CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… npx wrangler pages deploy sidequest/site/dist --project-name wigan-side-quest
   ```

**From the Cloudflare dashboard:** Workers & Pages → Create → Pages → Upload assets → upload the `dist` folder.

## Limits of the static site

Accounts, photo uploads, reactions, messages and business sign-ups use Claude's artifact database. That database only works inside claude.ai, so on Cloudflare those parts are read-only. Making them work on the site itself needs a backend: a database, photo storage and sign-in, for example Cloudflare Workers, D1 and R2.

## Map data

The base map (roads, rail, rivers, canal, water, parks, and places such as stations, police and hospitals) comes from OpenStreetMap through `sidequest/basemap/build.py`.

Map data © OpenStreetMap contributors, under the ODbL. The attribution is shown on the map.
