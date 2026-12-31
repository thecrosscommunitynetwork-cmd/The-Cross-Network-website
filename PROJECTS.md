# Projects: what's built, what's waiting on you, what's next

Last updated: 14 December 2026

- **20 Dec 2026:** TCCN "What do you need?" enquiry page live at thecrossnetwork.co.uk/get-started ("Start a project" buttons go there). Each enquiry gets a thank-you email and info@ gets a notice; opt-in follow-ups on day 2 and day 7 with a stop link. Enquiries show in the Magpye admin panel (Insights → 🧲 TCCN enquiries). Map places can now hold a YouTube video (place editor → "YouTube video"), played only when a visitor presses play. Social posts review now has "🚀 Post today". Plum referral box on /money until 7 Jan (reminder set to remove the code).
## Recently finished
- **Enquiry funnel overhaul (25 Dec 2026, built, NOT live yet):** the join pop-up no longer blocks "Start a project", WhatsApp, email or "Send my enquiry". /get-started is two short steps, with the right box ticked from the page they came from, plus "Photos and video", "Something else" and "When do you need it?". Thank-you shows next steps (WhatsApp, the map, join free). Steps are counted (go:…, enquire:…). Heritage articles link to the Magpye Map, and every Magpye web page links to a TCCN quote. **Go live in this order: Magpye Map first (its server must know the new boxes), then TCCN.** Two test enquiries from "Jo" (a@example.org, jo@example.org) on 25 Dec can be deleted in Admin → Insights → TCCN enquiries.
- **LinkedIn adverts (24 Dec 2026):** LinkedIn posting works again (videos go up through LinkedIn's own upload, as Composio dropped its video steps). Adverts only, 3 a day (08:47, 12:19, 17:23), to Steve's own profile, each ending "Message us for a quote". Maker: `sidequest/marketing/linkedin-ads/build.mjs` (scripts in `ads.json`, facts only from thecrossnetwork.co.uk). First 12 made (24–27 Dec); the first two posted on 24 Dec. Next batch before 27 Dec.
- **YouTube posting works (23 Dec 2026):** Steve made his own free Google key (project "Magpye posting", in Testing: Google asks him to reconnect every 7 days until the app is published) and connected OMG Exploring and The CIC Insider through it in Composio (auth config "Steve own YouTube key"). First videos up: Holy Hand of Ashton and Beeston Castle on OMG Exploring. The clean-up now waits for every ticked platform before removing a video.
- **Cloudflare R2 storage (23 Dec 2026):** Steve switched it on (free up to 10 GB). Bucket magpye-media is connected to the site; all 378 videos and pictures moved there; database went from 329 MB to 2 MB. The hourly job moves new uploads across (marketing/move-to-r2.mjs). Second Google site verification tag added to the home page and verified.
- **23 Dec: daily discoveries.** 791 Ancient Britain places added (waiting for your check in Admin → Review → 🧭 Discoveries). A new batch arrives every day until 6 Jan, themed by weekday; each has an AI picture for its kind of place (labelled AI) and an OpenStreetMap credit. See sidequest/marketing/find-places/README.md.
- **23 Dec: Failed posts box** in Social posts: failed posts are retried at the next free time (up to 3 tries), with Try again and Leave it buttons.
- **23 Dec: YouTube by brand:** map videos to OMG Exploring, TCCN adverts to The CIC Insider; TikTok drafts for videos; posted videos removed from storage automatically.
- Listen button (speaker icon) on every picture page and archive article.
- Fuller place pages for search engines: nearby places, "Questions people ask", short titles, IndexNow.
- Stories and legends pages with picture headers, tags and topic pages.
- From the archives: 12 Past Forward articles, full text for paying members.
- New TCCN website live at thecrossnetwork.co.uk.
- Money made simple (thecrossnetwork.co.uk/money, linked in the footer): interactive savings sliders, start-early race, inflation, money pots (bank, ISAs, Lifetime ISA, Junior ISA, SIPP) and shares, bonds and ETFs for young people. Live 19 Dec.

- **Prospects and sales tracker (27 Dec 2026, live):** Admin → Insights → 💷 Prospects and sales. Every business contacted, quote sent, follow-up and sale, with which marketing brought them in, sales this month, win rate and a CSV for Excel. Website enquiries have an "➕ Add to sales tracker" button; follow-ups that are due show amber in "Needs my approval". `sidequest/marketing/deals.mjs report` gives a summary; `deals.mjs add` logs businesses Claude contacts (contact details stay in the database, never in git).
- **Post cards (27 Dec 2026, live):** each card now has 📍 Where it posts tickboxes (save straight away), 📅 Hold and move the date, and ❌ Don't post (removes it after a confirm).

- **My places (30 Dec 2026, live):** every signed-in member can ☆ save any place (no limit) and mark it visited; a photo taken at a place ("A photo from today", checked by location) marks it visited; Saved and Visited lists are on their profile (only they see them). The photo form has an "About this place" box and trespass advice. Photos still go to your review box unless the member is trusted.

## Waiting on you
- **Old railway stations (Disused Stations website, 30 Dec 2026):** the site is still updated (newest station July 2026) and gives dates, the railway company, what's left and a grid reference for 2,086 stations. It has no secure (https) version, so reading the ~454 likely North West pages would use ~454 Firecrawl credits. Steve said "not now". The list of likely North West pages is ready in the scratchpad if he says go (stations that are now houses would be left out).
- **WW1 & WW2 defences + Underground places (30 Dec 2026):** two new map layers are live but empty until you approve. Admin → Review → Discoveries: 11,238 defences from the Defence of Britain Archive in 9 area batches (dobe = East, dobsw = South West, dobn = North, dobw = West, dobs = South, dobcy = Wales, dobnw = North West, dobln = London, dobni = N. Ireland), and 313 underground places from Subterranea Britannica (sbuk = UK, sbabroad = abroad). 1,621 that looked like private homes and 1,748 already on the map were left out. The defences layer is always free (CBA/ADS terms). Waiting on Steve to approve.
- **Research sites list (30 Dec 2026):** the web links in Steve's list didn't come through. Waiting on Steve to paste the links or site names again.
- **Street map is the main map for everyone (30 Dec 2026):** Leaflet with OpenStreetMap streets, grouped pins, follow-me GPS, and all 5,696 discoveries at every zoom. Anyone can untick "Street map" in Layers for the drawn map. Note: the site is near Cloudflare's 25 MB limit (about 400 KB spare); moving story pictures to R2 storage would give room. If visitor numbers grow a lot, OpenStreetMap asks heavy users to move to another map-picture provider (free options exist).
- **Mental Health Buddies YouTube channel (30 Dec 2026):** Steve wants its own channel. Waiting on Steve to make it and connect it (Admin → Social posts → Connect a YouTube channel). Then: add it to the allowed accounts in CLAUDE.md, add a 'Made for kids' setting on the server (it currently always sends false), and load ep01b (new Kokoro voices) for his approval.
- **Old villages layer (28 Dec 2026):** 42 lesser-known old villages across England, Wales, Scotland and Northern Ireland (Heptonstall, Dent, Imber, Tyneham, Blanchland, Crovie, Cushendun and more), each with 2-3 facts reworded from Wikipedia and linked, and a labelled AI picture. They wait in Admin → Discoveries as **villages-2026-12-28** for Steve's check and "Approve all". Wycoller was left out because Wycoller Hall is already on the map. Five pins are approximate (Falkland, Snowshill, Tissington, Kersey, Great Tew).
- **Google and Facebook sign-in (asked 26 Dec 2026, merged and live on themagpyemap.co.uk 26 Dec; the two buttons stay hidden until their keys are added in Cloudflare):** two extra buttons on the welcome box and sign-in form; the email code stays the default and members keep one account. Visitors must now sign in (free) before using the map; the privacy policy, business directory, What's on and the separate place pages stay open. Needs merging and deploying, then Steve makes the free Google and Facebook keys (settings listed in `sidequest/server/README.md`). Each button stays hidden until its keys are in Cloudflare.
- **Niche and marketing plan (26 Dec 2026):** founder/marketing.md. Steve approved the "Get Found in Wigan" offer (live on thecrossnetwork.co.uk/web-design, 26 Dec). Capacity 4 to 6 website clients a month; more once Carina has a second PC after the first sale. List of 40 Wigan groups and heritage places built from OpenStreetMap: founder/leads/wigan-groups.md (private, never in git; the GitHub lookup saves only a locked copy). Next: write one personal message per group for Steve to approve.
- **Sellbird (approved by Steve 26 Dec 2026):** free open-source tool that finds local businesses, the owner, checks the email, writes a personal email and handles replies; nothing sends until Steve approves each one. Needs Steve's PC (share a folder in the Claude desktop app: Settings, Claude Code, Remote Control) or a Raspberry Pi 5 (4 GB) left on all the time, which Steve plans to buy at the end of January 2027 (his Pi Zero 2 W has too little memory) and his work mailbox connected by him. Then: target Wigan limited companies that could use a website (UK rules: no cold emails to sole traders without consent), daily report of interested replies; when one is ready to buy, give Steve their email so he can send the invoice.
- **Moving Bill Owen video (25 Dec 2026):** on your PC, open `sidequest/marketing/colab/heritage_scenes.ipynb` in Google Colab, choose T4 GPU, Run all, upload `bill-owen-scenes.zip` (same folder), wait about 1½ hours for 12 clips, then send back `heritage_clips.zip`. Claude then builds the moving version.
- **Birthday posts (asked 23 Dec 2026):** 16 Jan for Steve (CEO) and 15 Apr for Carina (co-founder, happy to be posted). 3 celebration videos each day using real photos Steve sends (none with children) and lines he gives; TCCN Instagram and Facebook, Magpye Map Facebook page and TikTok (not OMG Exploring). Waiting on Steve: 3 to 6 photos of each and a few lines about each. Remind him early January if not sent.
- **Extra storage (23 Dec):** not needed yet; staying on the free plan. Database is 259 MB of 500 MB (almost all videos and pictures). The hourly job checks it and warns Steve at 400 MB. Then his choice: switch on Cloudflare R2 himself (free to 10 GB) or Workers Paid ($5 a month).
- **Connect YouTube (23 Dec):** Admin → Social posts → 🔗 Connect a YouTube channel, once for OMG Exploring and once for The CIC Insider. Then I'll match OMG Exploring's videos to map places (Talgarth Asylum, Lancaster Ridge Lea, Crimble Hall, churches, Pagefield) and skip private homes.
- **59 new archive stories waiting for you (22 Dec):** Admin → Review → 📜 Stories waiting for checking. Each has two sources (Wikipedia plus English Heritage, National Trust, councils, museums or the BBC) and a map pin. None has a photo yet: Wikimedia is blocking our machine for now, so photos come in a later run.
- **VCFSE:** press **Publish** in Lovable to put the company number in the VCFSE footer (done 17 Dec, not yet published).
- **Stories waiting for checking (22 Dec):** 6 archive stories are in Admin → Review → 📜 Stories waiting for checking (Pretoria Pit, Little London, Mab's Cross, Samlesbury witches, Pendle witches, Boggart Hole Clough). Check facts, sources and pin, tick the box, then Approve. Little London needs a location.
- **Qwoted (journalist requests):** make a free Qwoted account ("source / brand"), then connect your PC so I can sign in and start the morning check. Steps in `sidequest/marketing/PRESS.md`.
- **Free local listings (biggest local SEO win, only you can do these):** check or claim the free Google Business Profile, Bing Places and Apple Business Connect listings for TCCN, using exactly: The Cross Community Network CIC, Wigan, info@thecrossnetwork.co.uk, thecrossnetwork.co.uk. Then ask happy customers for Google reviews.
1. **Google Search Console:** Magpye Map verified 14 Dec (HTML file, keep googlea8e6dc6e7fd171a4.html in build.mjs). Submit sitemap.xml if not done.
2. **Christmas folklore videos:** press **Approve this week** in the admin Social posts box (7 videos, 19:45 on 20–26 Dec).
3. **Local groups idea:** your message was cut off at "find an event that's happening at XYZ by …".
4. **Satellite map view:** free Mapbox account and token.
5. **DNSSEC for thecrossnetwork.co.uk:** asked IONOS (14 Dec) to add Cloudflare's DS record (key tag 2371). When they reply, Claude checks Cloudflare shows it Active. Domain Guard is back on; DNS Pro cancelled. IONOS confirmation sent from the registered email (14 Dec): cancel Virusscan + DNS Pro at period end, .uk auto-renew off, .info cancelled for account credit. Duplicate emails fixed: info@.com now forwards only to info@.co.uk.

## Recently finished (VCFSE)
- 14 Dec: VCFSE SEO upgrade published (new homepage title and text, 4 new guides + Guides page, funding news sign-up, breadcrumbs, sitemap dates) and new Start a CIC prices (Essentials £249, Complete £499). Cost 21 Lovable credits in total.
- After VCFSE moves off Lovable: write 6 more VCFSE guides and add llms.txt (free once moved).
- Next: submit vcfse.co.uk sitemap in Google Search Console; decide whether to keep the older "Stay updated" email box; plan moving VCFSE off Lovable.

### Linda, AI presenter for TCCN (ON HOLD, Steve will come back to it)
- **New idea (Steve, 16 Dec):** replace Linda with **Maggie the Magpie**, a cartoon magpie bird who promotes The Magpye Map. Start when Steve's PC is connected (free Colab graphics card for the animated, talking videos). Always labelled as AI.
- Files: `tccn/marketing/linda/` (portrait sheets rounds 1-3, test clip, week 1's 21 scripts, portrait script).
- Done: portraits (free SDXL-Turbo), lip-sync test clip (free SadTalker, about 35 min a clip on this machine), labelled "AI presenter".
- Waiting on Steve: pick a picture (I suggested round 3 no. 2, 3 or 4; avoid no. 6), voice "cori" or "southern" (no free North East female voice found).
- Plan when restarted: make clips a week at a time (21 clips), load into admin for approval, 3 posts a day on TCCN only, review after a month.

## Waiting on others
- **JAFCO Tools (web design lead):** email and mock-up sent 14 Dec to sales@jafcotools.com (supplies enquiry for CIC projects + website offer). Mock-up in prospects/jafco/. If they agree: quote, written scope, backup, separate WordPress 'Shop manager' user with an Application Password.

- **Magpye Explorer and member profiles (20 Dec 2026, live):**
  - Compared with Atlas Obscura: they use Apple's web map (MapKit JS), member "Added by" credits, member profiles and area leaderboards. Their place text is copyright, so only use it as leads and write our own.
  - Live: member profiles (name, 200-letter bio, photo for 16+) checked in Review before showing; tap a leaderboard name to see it; "Added by" on member places; YouTube link on member pins.
  - Live but locked 🔐 "Coming soon": More, then Magpye Explorer. Around me (5/10/25/50 miles + Surprise me), bucket list, visited, collections with sharing, day-out planner with Google directions and places along the way, weekly challenge (badge + 100 points), hidden gem of the week (staff can pick it and write the story), explorer passport.
  - To let people in: Admin, then promo codes, offer "Unlock Magpye Explorer", set "How many places" (e.g. 100). Or give one member access on the Members page.
  - Early-access code MAGPYE27 is live for the first 50 members (21 Dec). Profile photos must be the member's own face; staff tick a box to confirm before approving.
  - Next: check the weekly challenges suit Steve.
## In progress
- **shadcn/ui look (Steve, 31 Dec 2026):** borrow its clean style (buttons, cards, menus, spacing) into our own CSS a bit at a time, starting with the Magpye admin panel. Upgrade only: nothing rebuilt in React, nothing removed. Show Steve a before and after of each piece.
- **LinkedIn (23 Dec 2026):** connected again; Steve wants its own LinkedIn content, not copies of the other posts. Still on hold until that content is made.
- **TikTok:** connected, but TikTok's stats don't include the account name, so the site can't yet confirm it's the.cross.network; nothing sent until that check is fixed.

## Next ideas (not started)
- **Magpye Map iPhone app, then Android (started planning 20 Dec 2026):**
  1. Done 20 Dec: the map was already installable (app manifest and icons). Added a "📱 iPhone and Android apps coming soon" card at the bottom of More, with home-screen steps and an install button on Android, plus a line in every page footer.
  2. Then: wrap it as an App Store app. Swift Testing only matters if we write native Swift code.
  - Apple fee waiver (checked on Apple's page 20 Dec): needs a nonprofit, school or government body, not one person, and the app must not sell digital goods or services. Not checked: whether Apple counts a CIC as a nonprofit. Steve to ask Apple when enrolling as an organisation.
  - Paid memberships must stay on the website, not inside the app, or the waiver is lost.
  - App shell built (21 Dec): `sidequest/app-shell` (Capacitor, opens themagpyemap.co.uk, payment buttons hidden in the app). Free GitHub Mac build: `.github/workflows/ios-app.yml` (unsigned). After Apple approves: signing + TestFlight, then **Apple Maps (MapKit JS)**, which Steve wants first; it needs the membership (free up to 250,000 map views a day).
  - 21 Dec: Steve now has a DUNS number for TCCN. Steve enrolled TCCN in the Apple Developer Program as an organisation (21 Dec). Fee waiver also requested. Waiting on Apple's reply to both; don't pay until they answer the waiver.
- News feed: events, shout-outs and private feedback.
- Site reviews: members rate 1 to 5 stars.
- Optional mobile number (WhatsApp) at sign-up.
- Sign-up spin wheel for the first 100 new members (January).

## Magpye Map in VR (in progress, NOT live: Steve wants it fully built first)
- Started 22 Dec 2026 for Meta Quest 2/3 (works in the Quest browser, no app). Code in `sidequest/vr/` (see its README).
- Built so far: Map room (round table map of the Wigan area, 155 public places within 30 km, point at a pin to read about it, zoom/slide) and Cinema room (big screen playing our 21 hosted story films, labelled AI pictures and narrators).
- Only built with `VR_PREVIEW=1`; a normal build and deploy leave it out. No link on the site yet.
- Next: Steve tries it on his Quest when ready; then decide what else it needs before going live.
