# Alocup · Moda Kahve walkthrough

Open the [local manager dashboard](http://127.0.0.1:3875/loyalty) and the [guest receipt](http://127.0.0.1:3874/track/6nk-8smRqlDMZowtdjL5Pc-aEh61A6An3ajcQHUQpq4) in the same in-app browser used for the demo. These links require the local preview services. All balances and customer profiles are fictional. Changes persist locally.

## Try a sale and a reward

1. In **Program**, Bronze starts at zero confirmed orders, Silver at four and Gold at seven. These are editable status levels. All tiers share the earning rates. The sample café offers one point per lira and 5% store credit. Set either rate to zero to disable it. You can edit three reward names and prices.
2. In **Members**, search for Ece. In **Counter**, select MODA0051. Her starting balance is 450 points and ₺27.50. Enter ₺150 and a fresh receipt number such as M-104. **Record receipt** should show 600 points and ₺35.00. Reusing the number should be rejected.
3. Click Latte to redeem 300 points. Enter ₺10 and choose **Use credit**. The balance should now read 300 points and ₺25.00. The history appears below the controls.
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

## Before release

The pilot uses a single locked record per café for member balances and campaign history. Move growing histories into indexed transaction and delivery tables and load-test concurrent checkouts before a full rollout. Strengthen card ownership verification beyond the existing card-code recovery flow before allowing real value. Review birthday eligibility, consent records, refunds and cashier permissions. The counter in this preview requires manager access. The inbox works on the order page. Push delivery, wallet synchronization for the new balances, paid gift-card checkout and external point-of-sale integration are outside this preview.
