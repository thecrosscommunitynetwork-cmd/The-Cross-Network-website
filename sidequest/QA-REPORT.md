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
