# Samoan 101 for American Samoa

This English-supported target uses code `sm`, locale `sm-AS` and the name Gagana Sāmoa. The standard web, PWA and V4 language pickers include this text preview. It has not had a native-speaker review. Each lesson has eight terms, four paired sentences and practice questions. All lesson review flags remain false.

## Rebuild from the shared catalog

Run these commands from the web checkout with CORE60 and V4 pointing to the shared language repository and the V4 project. The single-language command preserves the other languages in the existing bundle index.

```sh
python3 "$CORE60/scripts/pack.py" add sm
node scripts/import-language-packs.mjs --from "$CORE60/out/bundle" --code sm
LT_PACKS_SOURCE="$CORE60/out/bundle" python3 "$V4/scripts/sync_language_packs.py"
node --test tests/samoan-pack.test.mjs tests/language-packs*.test.mjs
node scripts/audit-speak-lessons.mjs --module samoan-basics --target Samoan --native English
npm run dev
```

Check the phone and Watch resource changes before updating the V4 pack lock. Keep the locale separate from `as`, which is a different language. Never strip macrons or the glottal stop when making recording keys.

## Spelling corrections, December 30, 2026

137 corrections in 39 lessons were checked against published dictionaries and grammars, not by a Samoan speaker. Most add a missing macron or glottal stop. Another 65 possible changes, grouped into 19 questions, are waiting for a Samoan speaker and remain as they were. Typed answers must match the marks, so change the cache name in `public/sw.js` whenever lesson text changes. Otherwise a returning learner can be graded against the saved older lesson.

## Preview verification

| Stage | Lessons | Authored cue lists | Lists needing preparation | First and last lesson opened on mobile web |
| --- | ---: | ---: | ---: | --- |
| Foundation | 10 | 10 | 0 | 1 and 10 |
| Working | 30 | 30 | 0 | 11 and 40 |
| Master | 20 | 20 | 0 | 41 and 60 |

The cue list audit checks text, order and availability. Google Cloud voices.list returned no Samoan voices for sm, sm-AS or sm-WS. Neither playback nor audio run transitions have been verified. Keep speaking hidden until the course and audio are reviewed. Check both voices, repeat, continue and reordered runs at all six lesson boundaries before enabling audio.

## Prepare the audio list

```sh
python3 scripts/audio-library/prepare-samoan.py --project "$GOOGLE_CLOUD_PROJECT" --v4-resources "$V4/Resources" --output "$AUDIO_LIBRARY/samoan-101"
```

This checks the Google voice catalog and writes a recording sheet and JSON queue only. Both clients must match exactly. There are 544 unique texts for 720 study items and 240 repeated passage lines. Reuse one recorded rendition per text and voice across clients. Keep each provider and speaker version in a separate folder. Confirm American Samoan pronunciation and usage with a local reviewer before recording the full course.

## Private listening test on the web

The invitation opens the Samoan Reader. It carries a key in the URL fragment that the landing page removes immediately. The current tab keeps the key in session storage. Share the complete invitation only with listening testers. Keep it out of logs, analytics and this repository. Anyone with the link can open the test. Choose **End listening test** to clear the selection and key from the tab.

Only invited tabs fetch a voice bank. Each bank holds 545 distinct course recordings and 10 extra prompts, made before the December 30 spelling corrections. The 103 texts respelled since then have no recording in the bank and are generated on the device. The Original, Lower and Higher choices are three versions of one synthetic voice. Matching ignores punctuation, folds keyboard apostrophes and preserves glottal stops and macrons. Arbitrary uploaded text has no new speech generated for it.

Source audio was synthesized with [Meta MMS Samoan](https://huggingface.co/facebook/mms-tts-smo), with alternate pitch processing for the listening test. Keep this a private noncommercial evaluation under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Public course playback, speech recognition, and Speak runs remain disabled for Samoan. A future bank needs a fresh versioned path because the public audio directory is cached as immutable.
