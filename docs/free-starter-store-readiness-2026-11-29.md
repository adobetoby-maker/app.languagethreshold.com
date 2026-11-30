# Free starter and store readiness — 2026-11-29

## Approved access

The first ten Foundation lessons in every course area are free, without ads or paid AI calls. Web/PWA starter access requires an email account. Full courses and AI remain paid. Existing curricula, lesson/item IDs and progress are preserved.

Production cannot use the development demo entitlement. Access is scoped to the current resolved account, and stale profile/team/Apple replies cannot unlock another account. Paid content is withheld during access checks. Free handwriting uses self-check, missing word lists never trigger generation, unknown dictionary senses do not trigger AI lookup, and starter listening uses recordings/device speech without cloud synthesis. Speak remains paid.

## Verification

- TypeScript and lint passed (one existing Fast Refresh warning, no lint errors).
- 3,142 unit tests passed, including production demo and departed-account entitlement checks.
- Production build passed.
- Full browser smoke: 107 passed, 21 skipped, two assertions expected the former signup copy. Both assertions were updated; the focused seven-case Foundation rerun passed all seven. No claim of a clean unchanged full-run summary is made.
- Native iOS starter/progress tests passed 2/2 and simulator builds passed; Android starter/progress instrumented tests passed 2/2, UI first-ten/five-mode checks passed, release bundle/lint passed.

## Actual store state and remaining work

- Apple browser readback: version 2.0 Ready for Review, build 38 selected, manual release. Existing build does not contain starter changes. Release vault project ID/client credentials are absent from Keychain, and only a Development signing identity is currently available. A new signed candidate, purchase/restore verification and final listing readback remain.
- Google Play browser readback: Language Threshold package com.languagethreshold.core60v4, production inactive, changes not submitted. Closed testing requires at least 12 opted-in testers for 14 days; currently zero. No subscriptions exist in Console. Android Play billing and paid entitlement integration remain incomplete. The local AAB is unsigned; an upload keystore exists but is not wired into this source's release configuration.
- Recorded-audio gaps are in the main project checkpoint's per-lesson CSV. A missing clip does not mean the lesson needs authoring again. Do not synthesize or promote audio based on manifest presence alone.

These changes are local preparation. No store upload, submission, metadata change or public deployment was performed.
