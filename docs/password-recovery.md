# Password recovery

Production audit, December 23, 2026:

- Supabase Email OTP expiry was 3,600 seconds. It is now 86,400 seconds (24 hours).
- The exact `https://app.languagethreshold.com/account/password` redirect was missing from the Auth allow list. It is now allowed, preserving the existing entries.
- The old recovery email sent the user directly to Supabase's one-use GET verification endpoint. Email security scanners can consume those links. This is a documented failure mode, not proof of which client consumed an individual learner's link.
- The recovery template now points to the app's password page with the token hash in the fragment. Page loads never verify the token. An explicit Continue button POSTs `verifyOtp` for recovery, then displays the existing password form. The fragment is removed from the address bar; the token is held only in memory.
- Supabase shares `mailer_otp_exp` across email OTPs and email auth links, so the 24-hour setting also applies to those links. Tokens remain single use and a later request may supersede an earlier one.

Deploy the app page before applying `supabase/templates/recovery.html` as the hosted recovery email template. The hosted Auth config is managed separately from app deployments; do not reset unrelated Auth templates or allowed redirects.

Run `node --test tests/account-password.test.mjs tests/password-recovery.test.mjs` for focused checks. `scripts/verify-password-recovery-live.mjs` is an explicit operator integration test: it creates one isolated internal QA account without sending mail, simulates recovery-token ages of 23 and 25 hours, exercises the page and password sign-in, and removes the account in `finally`. Supply secure QA credentials through the local environment file or `LT_QA_API_KEYS`; never log keys, tokens, or passwords. It must not target a learner account.
