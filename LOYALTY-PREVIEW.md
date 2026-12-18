# Alocup · Moda Kahve walkthrough

Open the [local manager dashboard](http://127.0.0.1:3875/loyalty) and the [guest receipt](http://127.0.0.1:3874/track/6nk-8smRqlDMZowtdjL5Pc-aEh61A6An3ajcQHUQpq4) in the same in-app browser used for the demo. These links require the local preview services. All balances and customer profiles are fictional. Changes persist locally.

## Try a sale and a reward

1. In **Program**, Bronze starts at zero confirmed orders, Silver at four and Gold at seven. These are editable status levels. All tiers share the earning rates. The sample café offers one point per lira and 5% store credit. Set either rate to zero to disable it. You can edit three reward names and prices.
2. In **Members**, search for Ece. In **Counter**, select MODA0051. Her starting balance is 450 points and ₺27.50. Enter ₺150 and a fresh receipt number such as M-104. **Record receipt** should show 600 points and ₺35.00. Reusing the number should be rejected.
3. Click Latte to redeem 300 points. The balance should now read 300 points and ₺35.00. Credit requires a separate approval from a linked guest device. The history appears below the controls.
4. Manual receipts record spend only. Confirmed orders control visit counts, stamps and tiers. A collected mobile order with a claimed card earns automatically, so leave those receipts out of manual entry.
5. **Reward cost** estimates the reward cost relative to sales using your basket, target and item cost. Change the stamp goal separately in the existing stamp card settings.

## Run a birthday campaign

1. In **Automations** inspect the active birthday and 21-day win-back rules. The sample guest opted in with a birthday matching the demo date. Open the guest receipt and expand **Mesajlar ve tercihler**. The birthday message and one complimentary Filtre kahve should be visible.
2. In **Counter** select EK2RMF6F. Click **Filtre kahve Comp** and refresh the guest page. The item disappears after redemption. The message stays in the inbox.
3. In **Campaign** select a group, edit the copy and optionally attach an item. Leave the time blank for immediate posting or choose a future time in your browser's timezone. The eligible count excludes cards without consent. Each new campaign is a separate grant.
4. **Automations** can also welcome members with exactly one confirmed order, including existing members. Birthday rules run once per year per rule. Win-back rules run once per inactive period. Pause a rule to stop future posts. Future jobs are checked roughly every minute.
5. **Insights** shows repeat visits, consent and campaign results. Opened means the card inbox was opened. A return means an order was confirmed on that card within 14 days of posting. Several campaigns can count the same visit.

## Try gifts and migration

- **Gifts** lets you give one item directly to a member or issue a promotional gift code. Copy the code immediately. Select the recipient, paste the code and load it. Try the same code again to check single use. No payment is taken.
- **Import** includes two sample rows. Validate first, then import. Search for CAFE0071 to check four opening stamps and 210 points. Importing the same file again should fail without adding any rows. Use fictional data only. The CSV supports up to 500 cards per file with the header `code,name,stamps,points` and eight alphanumeric characters per code. Consent is off by default.
- **Members** exports the filtered list. The export is a reporting format and needs column mapping before reimport.

## Customer approval and updates

1. Open the [permanent member card](http://127.0.0.1:3874/club/46ec85a7-92bf-4597-8516-67d708e4be18) in the original in-app browser. The URL identifies Moda Kahve. The browser proves ownership of the guest card. The local sample EK2RMF6F starts with 250 points, ₺12.50 and a birthday coffee.
2. Enter ₺5 on that card and tap **Get code**. In **Counter** select the same card, set the amount to ₺5 and enter the six digits under customer approval. Select **Use credit**. Refresh the guest card to see ₺7.50. The code works once, for that exact amount, for two minutes. Five wrong guesses invalidate it.
3. **Insights** shows the selected card's balance, most recent inbox message and delivery activity. Local provider credentials are intentionally absent. The push and wallet panels preview data. They do not prove delivery.
4. On a configured device, opt into the inbox, then enable campaign push separately. Disabling campaign push leaves order alerts alone. Unsubscribing from the inbox removes the birthday and campaign subscription. Order tokens can expire independently of the permanent membership page.
5. Only owners can import, issue promotional codes or change club rates. Managers can operate the counter and campaigns. A printed card number alone cannot restore a card. Existing recovery uses a phone and PIN. Imported balances without a linked browser need an owner-verified linking process before customer self-service.

## Before release

Apply database migrations 012, 013 and 014 in order before the API update. Keep API_KEY and QREADER_API_KEY paired. The API refuses protected requests when the key is absent. Check VAPID keys on the API and Apple pass credentials on both services. Google Wallet uses only API-side GOOGLE_WALLET_ISSUER_ID, GOOGLE_WALLET_SA_EMAIL and GOOGLE_WALLET_SA_KEY (PEM). Enable the Wallet API in the Google Cloud project and give the service account Developer access in the issuer console. Use a Google account listed as a tester for demo mode. The customer button appears only with credentials present. In Insights, configured describes local key availability. It does not certify Google approval or device installation. Use a test café and opted-in test devices to verify push, unsubscribe, pass refresh, and credit redemption over HTTPS. Confirm the displayed balance after earning and spending. No production deployment or live customer send is part of this review.

Balance entries and delivery jobs are indexed separately. Balances, inbox records and preferences still use a per-café lock. Load-test large cafés and review retention before broad rollout. A provider may accept a retry after an interrupted delivery. Paid checkout is deferred. No funds are collected.
