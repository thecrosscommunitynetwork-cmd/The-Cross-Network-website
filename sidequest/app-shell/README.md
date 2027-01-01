# The Magpye Map app (iPhone first, Android later)

A small app shell made with Capacitor. It opens https://themagpyemap.co.uk inside the app, and adds
"MagpyeMapApp" to the browser's name so the site knows it is in the app (payment buttons are hidden there,
because app stores don't allow paying through a website).

- Settings: `capacitor.config.json` (app id `uk.co.themagpyemap.app`).
- iPhone project: `ios/` (Swift Package Manager, no CocoaPods).
- Offline page: `www/offline.html`.
- Build: GitHub Actions `.github/workflows/ios-app.yml` builds it on a free GitHub Mac (unsigned for now).
- The Capacitor command line needs Node 24: `npx -y node@24 node_modules/@capacitor/cli/bin/capacitor sync ios`.

Still to do after Apple approves the developer account: signing certificate and App Store Connect key
(saved as GitHub secrets, never in this repo), then upload to TestFlight. Apple Maps (MapKit JS) also needs the
membership.
