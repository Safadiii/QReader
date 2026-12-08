# TestFlight and App Store

## 1. Create the app record (App Store Connect, signed in as the account owner)
Apps -> + -> New App: platform iOS, name `alocup`, bundle ID `com.alocup.app`, SKU `alocup`,
primary language English.

## 2. Upload a build
    cd ios
    xcodebuild -project QReader.xcodeproj -scheme QReader -configuration Release \
      -destination 'generic/platform=iOS' -archivePath build/alocup.xcarchive -allowProvisioningUpdates archive
    xcodebuild -exportArchive -archivePath build/alocup.xcarchive -exportPath build/export \
      -exportOptionsPlist ExportOptions.plist -allowProvisioningUpdates

Then open `build/alocup.xcarchive` in Xcode (Organizer -> Distribute App -> App Store Connect), or set
`destination` to `upload` in ExportOptions.plist. Raise `CURRENT_PROJECT_VERSION` in project.yml
before every new upload.

After the app record exists, put its Apple ID number in `APP_STORE_ID` (web/lib/site.ts) once the
app is released: the order page then offers the app as a second choice.

## 3. TestFlight
Add yourself as an internal tester. Under the build, add an App Clip invocation with a real order
link (`https://alocup.com/track/...`), then launch it from the TestFlight app. TestFlight does not
show the Safari card; that needs the released app.

## 4. For App Store review
- Privacy policy: https://alocup.com/privacy   Support: https://alocup.com
- App privacy: collects "Device ID" (the push token), for App Functionality, not linked to the
  person, no tracking.
- Category: Food & Drink. Age rating: no restricted content. Price: free.
- Subtitle: Your order rings when ready
- Description: alocup tells you when your cafe order is ready. Scan the QR code on your order,
  follow it from received to ready, and tell the cafe you're on your way. For cafes that use alocup.
- Review notes: reviewers need a way to make an order. Give them a demo cafe login for
  https://alocup.com/dashboard (type it into App Store Connect only, never into this file) and say:
  create an order, scan its QR code, then mark it ready.
- App Clip card (default experience): image 1800x1200, subtitle "We ring you when it's ready",
  button "Open". Advanced experience URL: https://alocup.com/track
- Screenshots: 6.9-inch iPhone.
