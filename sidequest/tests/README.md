# Side Quest journey tests

`node tests/flow.js` opens `map.html` in Playwright's Chromium with a stand-in database, which is held in the test runner, and runs these journeys as a visitor and as admin:

- every page, checking for sideways overflow
- form checks, including the under-16 rules and the 80 m rule for today's photos
- send, review, approve, then the photo shows in the gallery with no email and first name only
- leaderboard points
- partner job points
- setting up competitions, entering and picking a winner

It prints PASS or FAIL for each check. Screenshots go to `$TMPDIR/wsq-shots`.

It doesn't test the real claude.ai database or photo storage.
