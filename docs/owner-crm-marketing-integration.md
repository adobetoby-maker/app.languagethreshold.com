# Owner CRM and My AI Marketing: integration plan

## Observed wiring (2026-12-20)

- Product owner area: https://app.languagethreshold.com/owner
- Bot: https://myaimarketing.worker-bee.app/?view=followups
- Bot implementation map: https://myaimarketing.worker-bee.app/?view=map
- Bot email stream: https://myaimarketing.worker-bee.app/?view=email-stream
- Resend has an enabled webhook at `https://myaimarketing.worker-bee.app/api/webhooks?provider=resend`. The latest 20 webhook deliveries inspected all had status success (December 15–18); this is evidence of HTTP delivery, not proof of downstream processing.
- Subscribed events include sent, delivered, bounced, complained, failed, suppressed, opened, clicked, delivery delayed, contact created/updated/topic updated and suppression added.
- The app's `/api/owner-marketing` separately reads provider email history; it does not currently join the bot's queue to customer records.
- `/api/crm-signup` forwards explicit opt-ins to LeaderHQ's public signup endpoint with a server-side form key; it also currently requires an authenticated, confirmed account email. Registration, marketing opt-in, confirmation, and delivery are distinct states. Verify actual LeaderHQ behavior before changing signup confirmation policy.
- The bot's source repository/worker deployment configuration has not yet been identified. No webhook or production configuration was changed.

## Intended workflow

Owner overview → metric → matching accounts → account detail → linked CRM contact → reviewed follow-up draft → bot queue → provider event timeline → next action.

For account rows, show both last sign-in and last practice, company role and entitlement, complimentary/test access, subscription status, delivery history, CRM notes, follow-up status and next due date. Add drilldowns for module/language, individual vs team, junior vs adult, invitations, and company entitlements when the corresponding owner API can return the exact roster. Don't use broad or approximate lists as exact rosters. Add visible source and date definitions and a distinct unknown state for unavailable data.

## Bot integration contract (proposed, not an existing API)

1. Locate the bot's source and deployment owner. Inspect the existing webhook handler, signature verification, event storage, deduplication, job execution, and provider message-ID mapping. Inspect LeaderHQ contact identity and consent/opt-out API.
2. Keep the existing Resend webhook as the event receiver. Verify signatures over the raw request body, deduplicate provider event IDs, persist delivery outcomes, handle retries and out-of-order events, and preserve bounce, complaint and suppression state. Do not create a second webhook without a demonstrated need.
3. Add an authenticated server-to-server read endpoint in the bot for a given site and internal customer ID (or an explicitly mapped provider contact ID). Return message status, timestamp, last contact, pending draft and next action; restrict fields and tenant/site ownership. Avoid email addresses in URL query strings or logs. Use short-lived service credentials or signed requests and a fixed allowlisted origin.
4. Add a separate idempotent draft-queue endpoint: app sends owner-approved draft ID, site ID, account/contact ID, campaign type, recipient reference, and requested timing. Draft creation must not trigger delivery. Require explicit review for manual sends; automated sequences require configured purpose, eligibility and opt-out/suppression handling. A registration or email-confirmation flag alone is not a marketing permission signal. Use parent/guardian contact for junior learners. Keep test/staff and complimentary access visible separately.
5. Add account lifecycle events (registration, first recorded practice, inactivity threshold crossed, subscription status changed, team invitation) through a durable server-side outbox with stable event IDs, retry/backoff and audit. Send only fields needed for the specific workflow. Stripe events must be reconciled before labeling a subscription as verified paid.
6. Add owner-only integration health: last successful delivery/event, queue counts, failures and retry state. Correlate bot message IDs with the same provider delivery receipt rather than double-counting.
7. Verify with synthetic adult/parent test accounts: duplicate event, invalid signature, retry, out-of-order, opt-out, disabled account, test exclusion, reviewed draft, delivery failure, and end-to-end provider receipt. Confirm no external customer email is sent during verification.

## Initial PR scope

Live directory-derived engagement counts and corresponding account filters, account-level CRM navigation with an explicit contact save, and correctly labeled subscription status. Existing owner authorization and reviewed customer email tools remain in place. No account or email changes are made by opening a drilldown. Bot-to-CRM write integration and complete granular company, language and junior drilldowns require further source/API verification.
