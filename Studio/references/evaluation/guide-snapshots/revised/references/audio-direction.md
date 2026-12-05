# Direct the soundtrack with the picture

For each significant visual event, record its sound purpose, priority, acoustic description, realism, duration, perspective, intensity envelope, unwanted characteristics and source preference. Use priority 0 to omit, 1 for background, 2 for support and 3 for focal events. Levels follow the event and actual mix. An incidental boat creak may be omitted while a water entry deserves a clear accent. Keep narration continuous when music makes room for an effect.

Search approved local recordings, existing generators and saved recipes first. Judge candidates by acoustic identity, narrative fit, timing flexibility, recognizability and mix compatibility. For tonal or electronic sounds use a suitable existing generator. For realistic material interactions prefer a checked recording. A fictional event can combine both when a comparison demonstrates an improvement. Retain the original bridge generators in assets/remotion-starter/audio as reusable implementation examples. Its military score and fixed event attenuation are episode decisions.

When local sources fall short, search a provider authorized for the production. Obtain item-specific rights and attribution information before downloading for use. Check current provider terms at retrieval. YouTube Audio Library, Sonniss bundles, Freesound, Pixabay and purchased libraries are candidates with different terms. Treat API access rights and recording rights separately. An AI audio tool is optional and must provide acceptable output and usage rights. If access or rights cannot be verified, record the unresolved cue and try an approved alternative.

Keep candidates in the episode workspace. Promote only quality-reviewed assets with verified commercial rights into the reusable library. Use assets/audio/registry.json as an ID-keyed registry when this new library is needed. Each entry records path, sha256, status, provider, creator, sourceUrl, originalFilename, license and version, licenseVerifiedOn, downloadedOn, attribution, commercialUse, redistribution restrictions, usageConditions, duration, sampleRate, category, tags and quality review. Search descriptions, tags, perspective and materials. Check hashes for duplicates, then listen before discarding variations with useful differences. Preserve publishing attribution with the episode.

Plan music's overall mood, tempo, instrument family, density and deliberate ending. Use compatible sections or synchronized layers for changes of intensity. Change the arrangement at narrative turns. Compare musical development separately from narrative fit. Reuse a coherent palette across topics while adapting mood. If procedural instruments sound artificial, compare an approved recording or simpler arrangement. Library and AI music require the same provenance checks as SFX.

## Episode mix adapter

The starter's existing audio/mix.py remains an example with its own score, effects, limiting and loudness report. For an episode with explicit audio decisions, scripts/directed-audio.py consumes audio-plan.json, src/timing.json and voice/voice.wav. Run it with the studio Python runtime containing NumPy and SciPy. It writes immutable runs under out/directed-audio/runs. Read out/directed-audio/current.json to locate the complete published run. Failed renders leave that pointer intact, and a repeated render verifies the same input identity and output hashes. Use event names from the actual picture timeline so a retake moves the corresponding effects.

An audio plan contains fps, cues and music arrays. Each cue has id, priority and purpose. An included cue also has event, optional offsetFrames, duration in seconds, realism, peakDBFS and either an approved asset ID or a recipe. Supported recipes are ding (frequency, brightness, decay), whoosh and stylized bubbles (rate). Recipes accept seed. Adapt other retained generators only when the episode calls for them. A realistic cue requires an approved recording. A focal cue can specify musicDuckDB, defaulting to −4 dB for its active window.

A music section specifies an approved asset ID, startFrame, endFrame, sourceOffset in seconds and gainDB. Choose compatible sections from the same musical identity. Alternatively a music section can provide recipe with kind score, tempo, tonicMidi, major/minor mode, seed, peakDBFS and an intensity array of event/value rows. Values from zero to one control retained pad, pluck and brush instruments at picture events. The score preserves a harmonic progression, varies the pluck pattern by phrase and fades to an ending. Specify purpose and identity for either source. Compare its musical quality with an approved recording before production acceptance. The adapter crops and fades sections, applies speech and focal-event ducking, and targets the plan's targetLUFS (default −16) subject to a −2 dBTP ceiling and writes a common gain across stems so they still sum to the master. Its measurements establish technical properties. They leave acoustic quality and intelligibility for listening review. Check local effect prominence against speech and music before approving a cue. The episode duration must be 50–70 seconds. Older examples retain their historical timing.

The user-approved history audition adds the retained `bolt_snap` and `splash_big` generator recipes. Their seeds, durations, intended gains, source license and listening evidence are recorded in [approved-presets.json](../assets/audio/approved-presets.json). They are stylized effects, not claimed field recordings. Their authored attacks are preserved; the ordinary cue fade remains for other recipes. Use that approval only for its recorded context and use cases. The independent recorded splash candidate remains unapproved.

Example cue

```json
{
  "id": "arrival",
  "priority": 3,
  "purpose": "Make the instantaneous arrival recognizable",
  "event": "teleport",
  "duration": 0.5,
  "realism": "synthetic",
  "recipe": {"kind": "ding", "frequency": 660, "seed": 7},
  "peakDBFS": -10,
  "musicDuckDB": -4
}
```

## Verify in context

Listen to isolated sources and the complete encoded mix. Check narration intelligibility, focal recognition, timing, phase in mono, repetition, music phrase transitions and the ending. Compare at normal and low playback volume and on an actual phone speaker when available. Record the device and exact reviewed intervals. Simulated filtering can flag risks but leaves physical-device performance unverified. Review clipping, integrated and local loudness, true peak and voice/background relationships alongside listening notes. Broadcast measurement methods do not prescribe the channel's YouTube loudness target. Follow the current narrator mix profile and measure after encoding.

For the directed-audio route, pass `--picture <locked-picture.mp4> --export <separate-final.mp4>` to scripts/directed-audio.py. It muxes the immutable mix, decodes the encoded soundtrack and checks the retained DSP's four-times-oversampled peak estimate against the −2 dBTP export ceiling. If the codec raises the peak above the ceiling, it reduces a common export gain and re-encodes, for at most three attempts. It verifies picture packet count, dimensions and frame rate, fully decodes the picture, and rejects picture/mix duration disagreement. Failed checks preserve the previous export. The sidecar `.export-qa.json` records source hashes, gain, attempts, loudness, estimated peak and duration padding. Apply the recorded export gain to all stems when reconstructing that encoded version. Listening remains required; this is technical validation, not artistic approval or a narration-model fix.

Record each failure as source quality, selection, timing, gain, masking or mix/export error with evidence. Correct the responsible component, then replay the same interval. A high effect peak alone cannot establish audibility. A music track's correct length alone cannot establish musical quality.

## Manage the reusable library

Use scripts/audio-library.py ingest with a provider URL or local licensed file and a metadata JSON containing the fields above. The command verifies the decoded signal, converts once to 48 kHz PCM24, preserves source/output hashes, and records a candidate. It checks duplicates before adding registry entries. Current HTTPS providers include OpenGameArt, Kenney, Freesound, Sonniss and Pixabay. If a provider denies access, choose another authorized source. Follow ordinary authentication requirements where applicable.

Use approve with the candidate ID and a review JSON containing accepted, reviewer, method, notes and useCases. Supply an actual listening review before promotion. The registry lock prevents concurrent updates from overwriting each other, and writes use atomic replacement. Approved assets are copied into approved storage while candidate provenance is retained for recovery. A repeat approval reuses the registered item.

Use search with an acoustic query such as heavy water entry. Search considers descriptions, categories, tags and perspective and expands common acoustic synonyms. Only approved assets appear in production search. Compare the returned candidates in context and record why the chosen effect fits. Generated presets remain recipes in the episode plan until review establishes their reuse value.

The initial Peludo water splash is retained as a candidate with CC0 provenance from its OpenGameArt item page. Its sample rate conversion and rights metadata are checked. Acoustic suitability remains pending a listening review. The registry implementation has passed an isolated temporary promotion/search test, which leaves the real candidate unapproved.


For camera sounds, distinguish launch, fastest travel and arrival. A camera key may name the arrival frame. Compare the actual sampled camera path with the effect envelope and place the accent on the intended movement. Do not start a whoosh after the destination has already been reached, or apply a fixed time offset without checking the camera implementation. The scale regression records a separate travelLaunch event for its 22-frame main move.

## Later score sections and audiovisual previews

Generated score sections use the absolute picture clock by default. A section beginning at frame 123 takes its score from 123/fps seconds, preserving harmony and event-driven intensity. Recorded asset sections start at the asset's beginning by default. An explicit sourceOffset (seconds) overrides either default; check phrase continuity and event alignment when deliberately restarting or reusing a phrase. A nonzero-start regression compared the section with the full score away from the section's edge fades; the corrected stems differ only within PCM rounding.

For a hybrid effect, author multiple approved-asset/procedural cues on the same event, each with its own purpose, level, envelope and priority. Verify the layers together in context. A summing test proves the shared-event route, not that an arbitrary combination sounds better. Optional AI audio can enter through the same rights, metadata, ingestion and listening gates; no AI sound service is assumed installed.

Pass the complete locked packet, including timing and audio, to the perspective animatic. Its markers show actual positive-priority cue onsets, omitted incidental cues, event handoffs, music identity and planned energy. Target energy interpolates between authored events; bar energy shows the recipe's arrangement sampling. These are directing markers, not loudness or listening approval. Attach the same mix to the animatic with the existing directed-audio exporter for an inexpensive audiovisual review before a full world render.
