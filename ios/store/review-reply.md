# Reply to App Review (Guideline 2.1, information needed)

Paste the text below into "Reply to App Review" in App Store Connect, and ALSO into the
Notes field of App Review Information. Attach the screen recording to the reply.
Do not put the demo login in this file: it stays in the Sign-In fields only.

---

Hello,

Thank you for the review. Here is the information requested.

1. Screen recording: attached. It was recorded on a physical iPhone on the latest iOS. It starts
   with launching the app, then shows the full flow: the cafe creates an order in the dashboard,
   the guest scans the order's QR code in the app, puts the phone away, the cafe marks the order
   ready, and the guest's phone rings. The app has no accounts, no user-generated content and no
   paid content.

2. Purpose and audience: alocup is a digital pager for cafes. Instead of a plastic buzzer, the
   guest scans a QR code on their order receipt and their own iPhone alerts them when the order
   is ready, even when the phone is locked. Target audience: cafe customers who order at a
   counter and wait for their drink. It saves cafes from buying and cleaning pagers, and lets
   guests sit anywhere instead of watching the counter.

3. How to use it: the guest app needs no account. The reviewer needs a cafe login to create an
   order. Sign in at https://alocup.com/dashboard with the demo account entered in the Sign-In
   Information fields of this submission. Then: (a) create an order and open its QR code,
   (b) in the app tap "Scan code" and scan that QR code (or open the order link), (c) allow
   notifications, (d) in the dashboard mark the order "Ready": the phone rings and shows
   "Your order is ready!", (e) tap "I'm coming" to tell the cafe.
   The App Clip opens from the same QR code with the iPhone camera.

4. External services: our own web server and API (alocup.com, hosted on Fly.io), a PostgreSQL
   database (Neon), and Apple Push Notification service for the alerts. No third-party
   analytics, ads, or login providers.

5. Regional differences: none. The app works the same in every region. The interface is
   available in English, Turkish and Arabic.

6. Regulated industry or third-party material: none.

7. In-App Purchase: none. The app is free and has no in-app purchases.

Thank you,
Faisal Alnajjar

---

## Reply to the 2.1(a) "demo QR code" request (paste into Notes and the reply)

Hello,

Thank you. A sample QR code that is always valid is available without any login at:

https://alocup.com/demo

Press "Create sample order": the page shows a fresh QR code. In the alocup app tap "Scan code"
and scan it (or open it with the iPhone camera for the App Clip), allow notifications, then press
"Mark ready" on the same page. The phone rings and shows "Your order is ready!".
Each press creates a new sample order, so the QR never expires. A QR image attached to a message
would expire after 24 hours, which is why we provide this page instead.

Best regards,
Faisal Alnajjar
