# Reusing existing audio

Set LT_NATIVE_SOURCE to the native V4 checkout. LT_AUDIO_LIBRARY optionally overrides the shared library directory; LT_MEDICAL_AUDIO_CACHE overrides the resumable medical batch directory.

Run import_native_recordings.py to validate and index native V3/V4 assets without altering source apps. Then run sync_shared_hd_audio.py --web /website/checkout --junior /junior/checkout to backfill exact text matches and update the tally. --watch refreshes local source exports while medical generation continues; it does not deploy or commit changes.

The inventory retains text, exact voice/model/accent metadata, source, duration, file hash and bytes. Native Gemini audio stays distinct from Chirp. The generator checks completed Chirp assets before making paid synthesis requests. No provider credentials are stored by these tools. Older original-model-unverified files remain labeled as such. Run generate_medical_hd_audio.py only when synthesis is authorized; importing and syncing do not synthesize.

## Web and PWA HD recordings

`sitewide_hd.py --output PATH` writes a coverage summary and text/voice inventory.
It checks the shared cache, already published assets and local review files before
counting a synthesis gap. The V4 placement pack is matched against the native
manifest and its exact-text, voice and SHA-256 receipts. Historical Spanish
lookup aliases are counted as existing coverage by their existing lookup rules.
Use the summary to estimate only the missing scope. It covers fixed curriculum
and Reader inputs and excludes live conversation, user-entered text and draft
archives.

For a bounded synthesis batch use `--render --context CONTEXT --limit COUNT
--max-characters COUNT --project PROJECT`. Use `--prefix` to cover several source
contexts together. Successful requests are saved with normalized input,
exact provider voice and checksum. A submitted request with no verified result
stays pending for reconciliation before another paid attempt. Run against the
same output directory to preserve the ledger across batches.

After listening review, `--stage-approved APPROVALS.json` takes a mapping of
clip IDs to the SHA-256 of each approved MP3. It verifies and stages those bytes
and writes the web lookup index. It can reuse exact V4 placement recordings and
recordings from the batch directory. The web player prefers the saved asset for
that voice, and won't spend another synthesis call when playback of a published
recording fails. Source-only drafts and personalized Speak remain outside this
index. Staging doesn't deploy the assets.

## Free starter coverage

The starter audit takes the first ten lessons of each web Foundation course and
uses the V4 starter selector's first ten lessons per bundled course. It covers
authored cards, Reader lines and verb audio. Pass a local build-file listing with
`--build-index` and a supplemental release manifest listing with `--manifest-index`.
The output tracks the existing exact HD matches and recording-only archive
matches separately. Native-only unreviewed lesson sources are reported without
entering the synthesis queue.

Run `starter_hd.py --output PATH --status` to reconcile the batch with the MP3
bytes and produce the per-lesson CSV. The library stays private until the exact
audio is approved and staged for a release.

The same approval mapping can stage native audio. Run
`stage_v4_starter_hd.py --pool PATH --approvals FILE --resources V4_RESOURCES`
against a V4 iPhone release staging copy.
`stage_android_starter_hd.py --pool PATH --approvals FILE --assets ANDROID_ASSETS`
checks the exact Android starter card text and stages the default Spanish voice.
Keep the full phone library out of the Watch pack. The native scripts do
not sign, upload, alter course access, or change progress identifiers.

The render option `--private-draft-languages French Italian` selects only the
separate unreviewed native inventory. Its output stays in the private folder
with the exact synthesis text and recording checksum.
