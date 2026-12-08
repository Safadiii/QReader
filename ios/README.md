# alocup iOS (App Clip)

`QReader` is a tiny parent app (an App Clip must ship inside one). `QReaderClip` is the product:
scanning the order QR opens it, it shows the order, polls every 3 s, and registers for APNs.

Regenerate the Xcode project after editing `project.yml`: `brew install xcodegen && xcodegen generate`.

## Test in the simulator (no Apple account)
    xcodebuild -project QReader.xcodeproj -scheme QReader -sdk iphonesimulator \
      -destination 'platform=iOS Simulator,name=iPhone 17 Pro' -derivedDataPath build CODE_SIGNING_ALLOWED=NO build
    xcrun simctl install booted build/Build/Products/Debug-iphonesimulator/QReaderClip.app
    SIMCTL_CHILD__XCAppClipURL="http://localhost:3000/track/<token>" xcrun simctl launch booted com.alocup.app.Clip

## Before it works for guests
Done: bundle IDs `com.alocup.app` / `com.alocup.app.Clip`, team, `appclips:alocup.com`, and
`web/public/.well-known/apple-app-site-association` (live only after the website is deployed).

1. Connect an iPhone (Developer Mode on) so Xcode can register it.
2. Add an app icon.
3. Make the full app open order links too; today it only shows a static screen.
4. In App Store Connect create an App Clip Experience whose URL prefix is `https://alocup.com/track`.
5. Create an APNs key; fill `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_BUNDLE_ID` (= the *clip* bundle ID), `APNS_PRIVATE_KEY` in the backend `.env`.
6. Debug builds register as `sandbox`, Release/TestFlight as `production`.
