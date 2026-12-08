# alocup iOS (App Clip)

`QReader` is the full app: the fallback for guests, which scans or opens an order link and shows
its status, with the same ring as the clip. `QReaderClip` is the product:
scanning the order QR opens it, it shows the order, polls every 3 s, and registers for APNs.

Regenerate the Xcode project after editing `project.yml`: `brew install xcodegen && xcodegen generate`.

## Test in the simulator (no Apple account)
    xcodebuild -project QReader.xcodeproj -scheme QReader -sdk iphonesimulator \
      -destination 'platform=iOS Simulator,name=iPhone 17 Pro' -derivedDataPath build CODE_SIGNING_ALLOWED=NO build
    xcrun simctl install booted build/Build/Products/Debug-iphonesimulator/QReaderClip.app
    SIMCTL_CHILD__XCAppClipURL="http://localhost:3000/track/<token>" xcrun simctl launch booted com.alocup.app.Clip

## How a guest gets rung
Safari opens `https://alocup.com/track/<token>`, shows the App Clip card, and the clip subscribes
to push by itself when the card allowed notifications (up to 8 hours), otherwise after one tap.
"Ready" and "Ring again" push the cafe's chosen ring (`Shared/Sounds`, about 28 s). A phone on
silent vibrates instead.

Regenerate sounds and artwork: `python3 ios/tools/make_sounds.py`, and from the repo root
`swift ios/tools/make_assets.swift`.

## Before it works for guests
Done: bundle IDs `com.alocup.app` / `com.alocup.app.Clip`, team, `appclips:alocup.com`, and
`web/public/.well-known/apple-app-site-association` (live only after the website is deployed).

1. Connect an iPhone (Developer Mode on) so Xcode can register it.
2. Set the four `APNS_*` values on the server (see below).
3. Follow [APPSTORE.md](APPSTORE.md).
4. In App Store Connect create an App Clip Experience whose URL prefix is `https://alocup.com/track`.
5. Create an APNs key; fill `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_BUNDLE_ID` (= the *clip* bundle ID), `APNS_PRIVATE_KEY` in the backend `.env`.
6. Debug builds register as `sandbox`, Release/TestFlight as `production`.
