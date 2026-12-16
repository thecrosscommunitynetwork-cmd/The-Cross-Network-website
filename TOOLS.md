# Tools that run our 3 websites

Checked against the code on 16 December 2026. "Checked" means I found it in the code or used it myself. Anything I'm not sure of says so.

## Shared by all the sites

| Tool | What it does | Cost |
|---|---|---|
| **GitHub** | Stores all the code and keeps every change | Free |
| **Cloudflare** | Hosts the Magpye Map and TCCN, holds the database (D1) and files, runs the DNS and the padlock (SSL) | Free plan |
| **IONOS** | Owns the domain names, plus your email boxes (Mail Basic) | Paid (your IONOS bill) |
| **Claude Code (me)** | Builds and fixes the sites, runs the hourly job and the Sunday social routine | Your Claude plan |

## The Magpye Map (themagpyemap.co.uk)

| Tool | What it does | Cost |
|---|---|---|
| **Cloudflare D1** | The database: members, places, posts, social posts | Free plan |
| **Resend** | Sends sign-in codes, invites and other emails | Free plan (checked in code; plan level not checked) |
| **Stripe** | Card payments, payment links, donations and the webhook that records paid jobs | Fee per payment only |
| **Composio** | Posts our approved posts to Instagram, Facebook, YouTube and your LinkedIn | Free plan for posting |
| **GetAnyAPI (through Composio)** | The LinkedIn people finder, only when you switch it on | Up to about £2 a week, only when on |
| **OpenStreetMap** | The map itself and place data | Free |
| **Wikidata and Wikimedia Commons** | Place facts and free-licence photos (credited) | Free |
| **Historic England** and other heritage sites | Links and sources for place history (reworded, credited) | Free |
| **Ticketmaster and Skiddle** | Events for What's on (needs their keys) | Free |
| **Impact (utt.impactcdn.com)** | Affiliate tracking script for ticket links | Free |
| **Google Search Console and Bing / IndexNow** | Tell search engines about new pages | Free |
| **OpenSEO** | SEO checks I run from here | Uses OpenSEO credits |

## The Cross Network (thecrossnetwork.co.uk)

| Tool | What it does | Cost |
|---|---|---|
| **Cloudflare Pages** | Hosts the site (project "thecrossnetwork") | Free plan |
| **The Magpye Map's sign-in and admin** | The "Join our network" sign-in and all approvals happen in the Magpye admin panel | Free |
| **Google Search Console and IndexNow** | Search engines | Free |
| **Etsy** | Your shop link (thecrossmedia) | Etsy fees only |

## VCFSE (vcfse.co.uk)

| Tool | What it does | Cost |
|---|---|---|
| **Lovable** | Builds and hosts the whole site for now | Your Lovable plan |
| **Lovable's database and payments** | Lovable said a payment setup is incomplete. **Not checked by me** what it uses underneath. | Not checked |

When VCFSE moves off Lovable, it will join the other two on Cloudflare.

## Making videos and pictures (all free, run here)

| Tool | What it does |
|---|---|
| **Piper** | Free AI voices (12 British voices; always labelled AI) |
| **ffmpeg** | Puts pictures, voice and captions together into videos |
| **Playwright** | Screenshots of the sites for videos, and the automatic browser tests |
| **Free AI picture maker** (runs on this computer) | AI pictures, always labelled AI |
| **SadTalker** | Talking-face test for Linda (on hold) |

## Notes and tests

| Tool | What it does |
|---|---|
| **graphify and the Obsidian vault** | A map of all the code and notes, so I spend fewer tokens |
| **Browser and server tests** | 150 browser checks, 63 server checks and 1,328 page checks on the Magpye Map; 431 on TCCN. They run before anything goes live. |

## Secret keys the Magpye Map uses

These are stored in Cloudflare, never in the code: Composio, Resend, Stripe webhook, Ticketmaster, Skiddle, the AI-submissions key, and a privacy salt.
