# Pager preview

This branch requires database/migrations/011_pager.sql on an existing PostgreSQL installation. The migration is additive. Apply it before the updated API. Fresh databases can also use the SQLAlchemy metadata. Keep the FastAPI lifespan enabled. Never run the demo against a real café database.

## Behavior

- A Ready transition schedules one reminder after PAGER_RETRY_SECONDS (60 by default, 0 disables it, maximum 600). The API checks due rows every three seconds. The database reserves the reminder with a row lock. Already seen, acknowledged, collected, manually re-rung, unscanned with no subscription, invalid and stale tickets are skipped.
- The screen marks seen only while a ready page is visible. A provider accepting a push is a separate event. OS delivery and sound cannot be inferred. A missed order prompts a verbal call-out. Manual re-ringing preserves the first seen timestamp.
- In queue mode, the guest sees the count ahead in their branch on the same business date. Moving the preceding ticket to Ready or Cancelled queues a single near-turn alert for the new front of the line. Test queue and café counter modes separately.
- The kitchen chime is enabled by a staff tap per tab. It plays a short preview and then sounds on newly observed pending orders. Browser autoplay limits still apply.
- When ratings are enabled, each collected ticket accepts one private note of up to 500 characters. Each manager or owner can open the 100 most recent notes with unresolved notes first, across that store. Resolving a note records the staff actor and time. The public order response exposes only whether a note was left. Establish a retention policy before live use.

## Optional WhatsApp channel

Disabled by default. Enable only after a dedicated WhatsApp Business sender and signed inbound webhook have been tested. The guest initiates a conversation by sending the prepared, order-specific message. Only the signed inbound sender can supply the recipient. No marketing, bulk sending or shared login-code destination is used.

- Web server settings are PAGER_WA_APP_SECRET, PAGER_WA_VERIFY_TOKEN and PAGER_WA_SENDER_ID. The webhook endpoint is /api/pager/whatsapp.
- API settings are PAGER_WA_SENDER_ID, PAGER_WA_NUMBER (international digits), PAGER_WA_TOKEN, PAGER_WA_SIGNING_KEY (separate high-entropy secret) and PAGER_WA_GRAPH_VERSION (supported version including v). Keep the web-to-API key configured. Never commit secret values.
- One send attempt per opted-in ticket. The number is cleared when the attempt is reserved or skipped. The cleanup worker expires unused numbers after eight hours. If a process stops between reservation and sending, the attempt remains unconfirmed. Do not retry ambiguous sends automatically.
- Test a real sender, number ownership, consent wording and provider responses in staging before activation. No real WhatsApp, APNs or Web Push destinations were used in the automated tests.

## Verification

Use a separate local PostgreSQL database named pager_test. Set PAGER_TEST_DATABASE_URL to its SQLAlchemy connection URL and run python -m unittest discover -s tests -v. The tests create a temporary schema and use mocked message providers. Run the web build and lint the affected routes and components. Test on an iPhone App Clip, Safari, Android web push and a physical staff tablet before release. Include permission denied, background, expired ticket, offline recovery and two simultaneous tills.
