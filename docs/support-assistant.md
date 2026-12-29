# Language Threshold support assistant

## Where it lives

The owner opens `https://app.languagethreshold.com/owner?tab=support`. Customers continue to email `support@languagethreshold.com`. Cloudflare Email Routing receives messages in the existing `app-support-email-agent` Worker, which retains ticket previews in its existing private KV and forwards mail to the owner's Gmail. Vercel hosts the owner interface and the authenticated drafting API. The Mac and this Codex chat are not runtime dependencies.

## Communicating and teaching

Open **Support assistant: instructions and training** to save response policies, a help guide, approved example replies and a courtesy-access offer of 0–31 days (default 30). Saving updates future drafts; it does not modify a model or automatically learn from customer messages. Include accurate product guidance, not private customer histories or secrets.

Open a ticket, enter **Instructions for this request**, and select **Prepare reply and next steps**. The assistant receives the text preview, saved guide and owner instructions through the app's existing AI provider. It receives no customer email address, attachments, account records or billing credentials. It returns an editable reply and owner checklist. Copying a draft into the editor does not send it or perform any account action. Existing explicit send confirmation still applies. Instructions persist in private Worker KV; one-off instructions and generated drafts are not durable conversation history.

The assistant is review-only. There is no automatic email send, billing write, customer identity inference, refund or account deletion. A customer's message cannot change these capabilities. Matching email/name is a lookup clue, not ownership proof. An email mismatch requires verification. Never ask customers to send passwords, card details or verification codes.

## Courtesy and cancellation policy

Respect cancellation independently of whether the customer accepts an offer. Verify account ownership, subscription ownership and current billing state. Stop renewal and read Stripe state back before confirming no future renewal. Check prior grants before granting one courtesy period. Complimentary app access must be separate from billing and must never create or restart automatic renewal. These are instructions and proposed actions in this version, not implemented billing controls.

## Release and operation

This change requires both the Worker policy endpoint and app release. Deploy the Worker first, preserving existing mail routing and other-brand behavior. The app needs its existing production-only `SUPPORT_INBOX_URL`, `SUPPORT_INBOX_TOKEN`, `ANTHROPIC_API_KEY`, `RESEND_API_KEY` and owner authentication configuration. Do not expose keys to client code. An absent or unreachable Worker policy endpoint fails visibly; it must not silently use unsaved policy. No DNS changes or new customer email address are needed.

The owner must open each ticket to request a draft; arrival does not yet trigger background AI processing. Full conversation history, signed-in customer verification, durable action receipts, scoped Stripe cancellation, expiring app-access grants, duplicate-safe billing operations and delivery callbacks are subsequent stages before automatic operation. Do not advertise this review assistant as an autonomous customer service representative.

## Validation

Run typecheck and the focused owner, inbox and assistant tests. The assistant transport test uses a synthetic hostile message and mocked provider to verify a tool-free request and no billing/email calls. It does not establish model resistance to all prompt injection or evaluate live response quality. Browser checks use synthetic sessions and mocked APIs on desktop and phone. Before activation, test several real product questions in owner review mode and correct the help guide.
