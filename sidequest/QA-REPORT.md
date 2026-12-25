# QA report: Wigan Side Quest (map.html), 4 December 2026

This test pass follows gstack's `/qa` method: explore, write down evidence, fix, re-test.

gstack itself wasn't installed, because its setup changes the assistant's own settings, which this session doesn't allow.

**Tests run in:** Playwright Chromium, at phone size (390×844) and desktop size (1280×800).

**Tests didn't cover:**
- **The database:** a stand-in that keeps its data was used, so the real claude.ai database and photo storage weren't tested.
- **Map tiles:** this server can't reach them, so the illustrated map was shown.

## Result
- 46 of 46 checks pass after the fixes.
- 2 bugs were found and fixed.

## Bugs fixed

### ISSUE-001 (high): the leaderboard ignored approved posts and jobs
- **Before:** the score was only saved when someone collected a quest stamp, or when the app opened before the person's posts had loaded. Approved photos (+50 each) and partner jobs (+500 or +1,500) showed in the header but never reached the leaderboard. Every visitor also got a 0-point leaderboard row.
- **Fix:** the score is saved whenever it changes, and only after the person's own posts and the review results have loaded. A person with 0 points and no existing row isn't added.
- **Evidence:** the old version fails `score-includes-approved`, `score-after-job` and `no-empty-board-rows`. The fixed version passes all three (50, then 550 points).

### ISSUE-002 (medium): two competitions starting on the same day overwrote each other
- **Before:** a competition's ID was its start date. Saving a second competition with the same start date silently replaced the first, including its winner, and its entries moved to the new one.
- **Fix:** each competition gets its own ID.
- **Evidence:** `comp-same-day-keeps-both` passes.

## Checked and working
Visitors:
- every page loads with no sideways overflow and no JavaScript errors
- visitors can't open the admin pages
- the form rejects:
  - no photo
  - a file that isn't a photo
  - no title
  - a bad email
  - under-16s without the adult's details
  - the permission boxes not ticked
  - a "photo from today" sent more than 80 m away
- Esc closes the form

Admin:
- the review queue shows the email and the under-16 and entry fee flags
- approving needs the confirmation tick
- approved posts appear in the gallery without the email and with the first name only
- competitions:
  - creating one, with the end date after the start
  - entering one
  - picking a winner

## Points to note for later
- The review page can be reached from More while the admin side is switched off, so the header stays light. It's only cosmetic.

## Follow-up: new features, 4 December 2026
Added:
- reactions (👍 👎 💛 🙂) on photos and heritage stories
- share buttons
- reporting a photo, with a take-down queue for admin
- admin messages with an unread dot on the bell
- account suspension (read-only while it lasts)
- withdrawing or asking to remove your own posts
- heritage story photos (admin only)
- a marketing email opt-in
- a privacy policy page
- a user-facing photo check that hides camera and location details

**Tests:** `tests/flow.js` now runs 86 checks, all passing.
- The header was checked at 360, 1000, 1280 and 1440 px wide.
- Tabs move into the header from 1180 px, and are kept clear of the buttons on the right.

## Follow-up 2: business directory

Added:
- a **Local businesses** page (More → Local businesses), with search and a type filter
- business pins on the map, with their own "Businesses" layer chip and a "Website" button
- a **List your business** form:
  - plan: £10 a month or £100 a year
  - name, type, description (300 characters), website, address or map position, logo
  - contact details, and terms to agree to
- the applicant's account page shows the status (waiting, live until a date, expired) and a pay or renew link
- **Admin → Businesses** (from the Dashboard):
  - where to paste the two Stripe Payment Links
  - approve or reject applications, setting the paid-until date
  - +1 month and +1 year renewals, hide, edit, replace logo, delete
- a listing drops off the map and the page by itself after its paid-until date

**Privacy:** the contact name, email and phone stay in the application, which only admin and the applicant can read. They are never copied into the public listing.

**Website links** must be https. They open in a new tab, marked as sponsored.

**Payments:** there is no Stripe connection in the app. Admin checks the payment in Stripe and sets the paid-until date. The pay link fills in the applicant's email and a reference.

**Tests:** `tests/flow.js` now runs 104 checks, all passing. These include:
- a bad website being refused
- other Stripe-looking links being refused
- no contact details in the public record
- an expired listing being hidden
- a renewal starting from today

## Follow-up 3: invoices, renewals, export, map layers, website

**Business sign-up**
1. The business sends its logo, website, description and business email ("More → Add your business").
2. They see that an invoice will be emailed for £10 or £100.
3. Admin approves. The listing waits under "Waiting for payment", with a "Copy invoice email" button.
4. Admin presses "Paid" and the logo goes live.

**Renewals due**
- The list shows listings that run out in the next 30 days, or that ran out in the last 90.
- Each has a reminder email to copy and one-tap renewals.

**Export**
- Members and businesses can be copied for Excel or Google Sheets.
- Text that a spreadsheet could run as a formula is made safe.
- If copying is blocked, a copy box is shown instead.

**Fixed:** the admin business page didn't refresh after pressing Save.

**Map**
- The map can now draw roads, rail, rivers, canal, water, parks, and stations, police and hospital icons from OpenStreetMap data.
- Pressing the location button now also says which road you're on.
- Place deep links (`#at-<place>`) work.
- **Waiting:** the map data download is blocked by the session network for now, so this layer is empty until `sidequest/basemap/build.py` is run.

**Website:** `sidequest/site` builds a Cloudflare Pages site with the SEO, GEO and AEO pages.
- `check.mjs`: 51 checks pass.
- Lighthouse: SEO 100 on every page tested. Accessibility was 94 to 95 and Best Practices 93 to 100, before the fixes below.
- Fixes since: marker labels, and footer link tap targets.

**Tests:** `tests/flow.js` runs 120 checks, all passing.

## Follow-up 4: dropdowns, autofill, add your own place

**Dropdowns**
- Every choice box in the app now opens an in-page dropdown, not the phone's pop-up picker.
- In the share form, each kind of post has a short hint.
- Boxes that are drawn later (the admin pages) are converted automatically.
- Dropdowns stay in step when the app changes a value.
- They support the keyboard (arrows, Home, End, Escape).
- A live refresh waits until the open dropdown is closed.

**Autofill**
- Name and email are filled in from the person's last post or business application, or from what they typed last time on this device.
- A "Not you? Clear" link removes them.
- From the photo's own details:
  - the year is filled in for old photos
  - the place is chosen if the photo was taken within 300 m of one
  - the date taken is shown
- The privacy policy has a new "Saved on your device" section.

**Add your own place**
- The Place dropdown ends with "+ Somewhere new".
- Choosing it asks for a name, an optional address, and the location: from the photo, from where you are, or picked on the map.
- In the review queue the new place shows with an OpenStreetMap link and an "Also add this place to the map" tick box.
- On approval, the place is added and the photo is linked to it.

**Tests:** `tests/flow.js` runs 146 checks, all passing. `site/check.mjs` runs 51 checks, all passing.
