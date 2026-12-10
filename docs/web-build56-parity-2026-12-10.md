# Website checks against V4 2.0 build 56

Website baseline: `911d9961f`. The native reference is V4 build 56 as requested;
no native app changes are included. Native `SpeakHubView.swift` exposes per-reply
translation, and `StudyActivity.swift` uses a 60-second idle limit.

| Flow | Result and evidence |
| --- | --- |
| Chat EN, entire partner reply | Added the missing per-reply native-language button. Independent translation requests preserve the conversation. A reply over 6,000 characters exercises multiple bounded batches, retry, the final English paragraph, hide/show and caching. |
| Audio-only Speak while locked | Existing DriveMode uses `playPracticePause` on the media timeline between cues, the playback audio session and Media Session controls. Audio lifecycle and abort tests pass. iPhone Simulator played new recorded phrases across screen lock in Safari and the installed PWA. Corrected the focused player positioning in the optimized website build. |
| Study idle/resume | Browser checks pass on the current Study screen. After 60 seconds idle, two further idle minutes add zero time. New interaction resumes counting only new seconds. No timer implementation change was needed. |
| Orthopedics mission | Browser checks open `scenario_version_orthopedics_lesson_1_es_v1`, expand Lesson goals and tools, verify the mission objectives, submit two typed Spanish replies, and receive two partner responses. No mission implementation change was needed. |

Validation:

- `npx playwright test -c playwright.build56.config.ts`: eight passing tests across desktop and iPhone-sized Chromium.
- `npx tsc --noEmit`: passed.
- `npm run lint`: passed.
- `node --test tests/practice-time.test.mjs tests/drive-lesson-run.test.mjs tests/remote-tts-owner.test.mjs`: 48 passing tests.
- `node --test tests/speaking-missions.test.mjs tests/speaking-admission-routes.test.mjs tests/speaking-security.test.mjs`: 41 passing tests.

The browser checks run locally with a synthetic account and intercepted AI,
authentication, consent, and audio responses. They exercise the real UI and request
contracts, but do not certify live-provider translation quality, production-account
entitlements or real iPhone audio. The standalone config supplies a dummy public
client key and does not require AI credentials.

On December 10, the optimized website build also ran on an iPhone 17 Pro simulator
with iOS 26.5. The same flows were exercised in Safari and from an icon installed
with Add to Home Screen. WebKit reported standalone display mode only for the latter.

| Simulator check | Safari | Home Screen PWA |
| --- | --- | --- |
| Full English translation of a 6,485-character partner reply | Final paragraph displayed | Final paragraph displayed |
| Orthopedics mission | Goals visible and two typed turns answered | Goals visible and two typed turns answered |
| Study timer, measured in seconds | 100 → 159 → 159 while idle → 165 after interaction | 100 → 159 → 159 while idle → 165 after interaction |
| Speak during a 33-second lock observation | Two distinct Spanish phrase recordings started | Three distinct Spanish phrase recordings started |
| Unlock, then tap Pause | Playback continued on unlock and stopped on tap | Playback continued on unlock and stopped on tap |
| Focused player bounds in CSS pixels | 402 × 714 at (0, 0) | 402 × 874 at (0, 0) |

Simulator checks used a synthetic learner account and controlled AI responses. The
Speak runs played the public English recordings and bundled Spanish recordings
through WebKit. A native simulator lock action and the system lock screen confirmed
the lock interval. Playback and pause were checked against media events.

Remaining physical-device check: start audio-only Speak on an actual iPhone in Safari and
then the installed PWA, lock the screen across several prompt/answer/gap boundaries,
and verify that the next prompt starts, Pause stops the run, and unlocking does not
skip or duplicate a cue. Record iOS version and browser/PWA mode.
