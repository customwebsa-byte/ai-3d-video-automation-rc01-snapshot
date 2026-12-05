# Vertical Shorts captions

Use the approved 2D studio caption treatment for narrated vertical shorts that call for burned-in captions. On a 1080×1920 frame, the anchor is centered at x=540 and y=1248, or 65% from the top. The approved preset uses Arial Bold at ASS size 52, warm-white text, a dark 5-unit stroke, and a 1-unit shadow. The style and colors are defined in the [ASS preset](../assets/captions/vertical-shorts.ass), copied from the Roadster, Sea Star, and Yangwang subtitle tracks in the 2D studio. The ASS route uses FFmpeg's libass renderer. Current direction-regression fixtures render caption arrays as styled HTML in Remotion; they do not use libass. Review the actual output rather than assuming pixel-identical typography between these renderers.

Build the cues from the final placed narration. Each cue uses the approved script's spelling and the actual speech timestamps. Check phrase boundaries, technical terms, and timing against the final edit. Aim for one short phrase at a time, with up to 34 characters and seven words. The builder checks the waveform hash and stops on unrecognized word mismatches. It maps the verified transcription spellings of “sea floor” and “Ocedax” back to the script's “seafloor” and “Osedax.”

## Current direction-packet route

Use `scripts/lock-direction.py <episode>` with the studio Python runtime after reviewing `voice/words.json`. The resulting `src/direction.json` contains checked caption phrases, timing provenance and the narration hash. Supply that complete packet as Remotion input props to the episode's own composition. The current [frog fixture](../fixtures/direction-regression/unusual/index.tsx) demonstrates this route. The other four fixtures still use explicitly provisional preview packets. A successful preview render does not establish transcript accuracy.

For provisional work, `--preview` reads `voice/speech-audit.json` and writes a separate `src/direction-preview.json`. Keep its visible review status. Compare ambiguous words with the actual source audio. Zero-duration recognized words and compressed phrases are review flags, not evidence of speech. Preserve the raw audit and exact source-audio hash when recording a human correction, then relock and rerender the affected captions. Do not edit the narration audio or promote the whole transcript merely because one phrase was checked.

The user confirmed that the [scale ending](../assets/verification/2026-11-22/scale-caption-ending-listening-review.json) ends at “a meaning”. Its unsupported recognizer-only closing text was removed from the derivative audit; `voice/speech-audit.raw.json` preserves the original result. Three ending caption groups changed, while the source speech, camera, events and mix remained unchanged. The [before/after check](../assets/verification/2026-11-22/caption-correction-qa.json) records the rerendered correction.

## Retained ASS builder

`scripts/build-captions.py` remains available for the older episode schema: `voice-request.json`, reviewed `voice/speech-audit.json`, `voice/voice.wav` and `src/timing.json`. The direction-regression fixtures use a complete direction packet instead of that separate timing file. Do not run the legacy builder against them without deliberately providing the expected schema.

From the studio root, substitute a real episode containing that schema:

~~~powershell
python scripts/build-captions.py <episode> <episode>/subtitles.ass
~~~

The former Jupiter and whale commands describe historical episode folders that are unavailable in the current installation. The whale opening used a deliberate break after “A whale sank” (`--break-after 3`). Keep such a break only when it fits the current script. For an ASS export, use FFmpeg with libass and a system installation of Arial Bold. The starter's bundled Windows compositor build does not include the `ass` or `subtitles` filters; use the current Remotion packet route or a separately verified libass-capable build.

~~~powershell
ffmpeg -i out/final.mp4 -vf ass=subtitles.ass -map 0:v:0 -map 0:a:0 -c:v libx264 -preset fast -crf 15 -c:a copy -movflags +faststart out/final-captioned.mp4
~~~

Verify the entire encoded file decodes, the video has the original frame count and duration, and the audio stream matches the source. Inspect captions near the beginning, middle, ending, and important visual reveals at phone size. Confirm the caption anchor holds across cuts and that the last cue clears at the end of speech.
