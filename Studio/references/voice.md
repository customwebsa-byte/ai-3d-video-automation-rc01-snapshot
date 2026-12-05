# Local narration for 3D shorts

> Historical narration handoff. This records the former shared 2D implementation. Ordinary production uses the [3D-owned narration workflow](fast-narration-tutorial.md).

Plan the performance for new story shorts using the directed narration route below. The selected cloning voice is **SampleAudio Narrator**, profile `sample-audio-narrator-v1`, selected in the 2D studio on November 11. Earlier Ryan and Corrected Fresh Hook auditions describe different routes. The 3D narrator command reuses the 2D studio's reference WAV, transcript, corpus, hash checks, synthesis worker and exclusive model-job lease. The shared studio remains the source of its approved reference assets. The byte-identical [profile snapshot](../assets/voice/sample-audio-narrator-v1.json) records the configuration used here.

## Exact route

| Component | Settings |
| --- | --- |
| Speech model | Qwen3-TTS 12Hz 1.7B Base, revision `fd4b254389122332181a7c3db7f27e918eec64e3` |
| Conditioning | Recording `00`, source window 3.29–12.95 s. Reference is 9.66 s, 24 kHz mono. Full reference conditioning uses the exact transcript and audio, with `x_vector_only_mode=False`. |
| Generation | English, CUDA `cuda:0`, float16, eager attention, six CPU threads, seed 1004 per segment, 1,800 maximum new tokens and nonstreaming generation. The worker reuses package generation defaults for other parameters. |
| Decoding | Capture generated codes after the conditioning prefix and decode only those codes with the pinned local 48 kHz Qwen decoder on CPU. Mono signed PCM16. The worker uniformly attenuates only if the peak would exceed 0.98. Original timing and relative dynamics are preserved. |
| Packages | `qwen-tts 0.1.1`, `torch 2.8.0+cu126`, `transformers 4.57.3`, `soundfile 0.14.0`. |
| Speech audit | Offline `Systran/faster-whisper-small.en` at `d1d751a5f8271d482d14ca55d9e2deeebbae577f`. The local adapter uses CPU int8, six threads, beam 5, word timestamps, English, voice-activity filtering and no previous text or script prompt. |
| Mix baseline | Keep the generated mono take as the edit source. Preserve tempo and pitch and set levels at mix time. The 2D narration-first reference mix is 48 kHz stereo near −16 LUFS integrated with ≤−2 dBTP post-encode. Measure the actual MP4. |

The underlying [Qwen Base model](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-Base/tree/fd4b254389122332181a7c3db7f27e918eec64e3) supports reference-conditioned generation and multiple languages. This studio worker exposes pinned English narration. Its delivery follows the text and reference conditioning. Version 2 can audition CustomVoice or VoiceDesign with style instructions. The current workflow synthesizes nonstreaming English speech and fits timing through the script and selected takes. The 2D worker can batch stable segment IDs and cache exact text/profile matches. The version 1 adapter uses one continuous full-script segment. Version 2 supports performance-directed beats, selected takes and timed assembly. Speech recognition checks words and estimates times. It cannot judge performance, pronunciation nuance or intelligibility by itself.

## Direct the performance before synthesis

Use the [fast narration tutorial](fast-narration-tutorial.md) for new narrated 3D Shorts. Version 2 requests use the sampleaudio-fast-short profile for the approved sound. It selects the pinned SampleAudio Base route and community decoder with a 75 Hz high-pass, a 1.8 dB cut near 330 Hz, and a 1.5 dB boost near 3.9 kHz. Compare the Whale Fall Retake (`../projects/whale-fall-audio-forensics/Whale-Fall-Retake-15s.wav`; historical file unavailable in this installation) for voice clarity and the original read (`../projects/whale-fall-voice-test/original-workflow-extended/voice/voice.wav`; historical file unavailable in this installation) for momentum. The [profile record](../assets/voice/sampleaudio-fast-short.json) pins the approved example.

Start with a connected script and audition one complete spoken thought per stable segment ID. Preserve a contrast, name, number or payoff within one intonation contour. Use a connected read as a comparator for the assembled passage. Write short, pronounceable clauses with natural punctuation. Direct the reveal through stress, pitch and energy. The Base model gets the spoken text and reference conditioning. Delivery and emphasis fields support take selection. CustomVoice and VoiceDesign can be auditioned separately with their supported delivery instructions.

A connected comparator can use one segment. The default multi-thought example and joined audition commands are in the fast narration tutorial.

~~~json
{
  "schemaVersion": 2,
  "profile": "sampleaudio-fast-short",
  "maxAudioSeconds": 15,
  "segments": [
    {
      "id": "narration",
      "text": "Most food down here comes in tiny scraps, but this one whale can feed a whole community for decades.",
      "delivery": "Keep the explanation moving. Lift on one whale and land on decades.",
      "seeds": [1004, 1104],
      "takeSeed": 1004
    }
  ]
}
~~~

If a joined retake is useful, cut at a natural thought boundary and protect the last and first phonemes. The fast profile adds zero silence at joins by default. Quiet in the source clips can still make an audible break. Set pauseAfterMs only for an intentional timed gap and put its purpose in pauseReason. For the Whale Fall reveal, requesting 120 ms produced about 175 ms of quiet in a controlled edit of the approved takes. A 510 ms request produced about 565 ms of quiet. The measured result depends on the takes.

Run the audition, review, generate and align commands in the [tutorial](fast-narration-tutorial.md). The fast profile's final pacing audit uses 5 ms RMS windows at −49 dBFS and flags about 280 ms or more of quiet for review. It checks inside continuous reads and across joins. Word timings provide context. The waveform is used for quiet duration. Check isolated low voiced pulses and gaps as listening cues. Regenerate the phrase if the consonants or cut point are unclear. Write down the reason for longer deliberate pauses.

Omit outputSeconds to keep the generated duration. Use it for a deliberate end hold on an exact-length preview. Fit the narration with wording and take selection. The report separates the editorial end hold from the quiet tail already in the take.

For a separate voice audition, use a version 2 request with explicit engine, decoder and mastering settings. Use customVoice with a supported speaker or voiceDesign with a voiceDescription. The native decoder returns 24 kHz and is resampled once for the 48 kHz editing handoff. An optional Base reference object accepts a path relative to the 3D studio, the exact transcript and SHA-256 for a 24 kHz mono reference. Save the new request in a fresh episode folder when changing the script, voice settings or available seeds.


## Verify voice quality and mix

1. Listen at matched loudness to dry output, placed speech, master, and decoded audio of the same passage. Check on headphones and a phone speaker. Confirm missing, added, or mispronounced words by listening to the flagged section and verify the key word on a first listen. Check cut boundaries, exaggerated pitch, repeated breaths, harsh consonants and synthetic buzz. Note the exact file and time. Automatic words, pitch and spectral measurements can flag candidates for review.
2. Keep the audition source and premaster WAV. The optional master fields are highPassHz, mudCutDb, presenceDb, airDb, compression, deEss, and ceilingDb. Compare untreated speech with a very small correction first. Start around 80 Hz for the high-pass, 1–3 dB of cut centered at 330 Hz, and 1–2 dB of presence near 3.9 kHz where it helps. Air, compression and de-essing are separate choices. Audition speech restoration independently when a specific source artifact warrants it. Regenerate a take with smeared consonants or baked-in buzz if gentle processing leaves the issue audible.
3. Use the assembled 48 kHz mono voice and re-run alignment after a take, trim or pause change. Keep it centered in the mix. Carry stereo ambience through deliberate pauses. Put synchronized effects on their own stem and duck them under speech, particularly from 1–5 kHz. The current directed-audio adapter writes the narration, music and effects stems for directed takes. Compare the dry voice and timed mix at the same listening level. Measure the actual encoded soundtrack against the established target near −16 LUFS and at or below −2 dBTP.
4. Carry the actual word anchors and audio hash to captions, picture and cue timing. Review the performance from curiosity through reveal alongside the technical QA. Volume and exact text are part of the acceptance check. A review decision also needs natural phrasing, clear consonants, an expressive turn appropriate to the story, and a stable voice through the joins.


## Generate and align a single take

From `F:\ToolResources\AI-3D-Video-Automation` in PowerShell:

~~~powershell
node scripts/voice.mjs check
node scripts/voice.mjs generate projects/my-episode/voice-request.json projects/my-episode
node scripts/voice.mjs align projects/my-episode/voice-request.json projects/my-episode
~~~

For version 1, use a UTF-8 request such as `{"schemaVersion":1,"segments":[{"id":"narrator","text":"Your complete spoken script."}],"maxAudioSeconds":14.85}`. The budget is measured from the generated samples. Shorten or rephrase a take that overruns the planned video. Generate revisions in a fresh episode or take folder so the original WAV and receipt remain available.

- **Voice**. The command checks the selected 2D profile and dependencies, then reads a shared cached WAV only when text, model and reference identity, duration and audio hash match. Otherwise it invokes the pinned local worker. It writes `voice/voice.wav` and `voice/narration.json` under the 3D episode. Compare the exact take against the intended pace, emphasis, clean onset and speech continuity. The 2D studio's short-form guidance uses a 0.50-second maximum unintended speech gap.
- **Alignment**. Read `voice/speech-audit.json` and check the proposed `voice/words.json` against the placed WAV. The adapter only exports timings automatically for matching words and chronological intervals. Correct recognizer errors and numbers by listening, then record any timing edits and the WAV hash. Use `s` and `e` in seconds and `w` for the word. Rebase timing after trims or placement changes. Shot starts use `floor(s × fps)` as a starting frame. Review reactions and transitions around those frames.
- **Picture and mix**. Use the measured narration duration and end hold to lock the picture. Place music and effects behind the narration and inspect the encoded export. Compare the artistic fit at matched loudness if auditioning different takes.

The bridge mixer and this voice route share the 48 kHz PCM and `s/e/w` contract. The bridge's music and effect cues must be adapted to the new story.

## Restore missing runtime files

The sibling studio's reference and decoder passed their original SHA-256 checks. The pinned Qwen weights and matching CUDA runtime were restored and verified during the November 17 production run. Fresh narration succeeded with the original SampleAudio reference, and the offline Whisper route reproduced word timings from 48 kHz PCM. The adapter rebuilt the Qwen file manifest from the verified upstream revision.

Install what is missing when the pinned downloads are reachable. On this PC the bootstrap uses the 2D studio's Python 3.12 executable files to seed new local environments. The `AI_2D_STUDIO_ROOT` environment variable can point the adapter to an alternate copy of the 2D studio, with a matching configured 3D root.

~~~powershell
.\scripts\setup-voice.ps1 -Part qwen,runtime
.\scripts\setup-voice.ps1 -Part whisper,audit
node scripts/voice.mjs check
~~~

The [model lock](../assets/voice/model-lock.json) records the pinned Base, CustomVoice, VoiceDesign and Whisper revisions, large-file SHA-256 hashes and smaller Git blob identities. If an original Qwen manifest is present and matches the profile, the original worker checks it. Otherwise, the adapter can rebuild a manifest from verified upstream files and records the resulting checksum in each new take. Model weights, worker and generation settings stay tied to the pinned values. The original 2D speech-audit script was missing, so the 3D route provides an alignment adapter for the same offline recognizer model. [Pinned Whisper model](https://huggingface.co/Systran/faster-whisper-small.en/tree/d1d751a5f8271d482d14ca55d9e2deeebbae577f)

## Source locations

- 2D profile selection and approval history live under `F:\ToolResources\AI-2D-Animation-Studio\03_Configuration\Voice\default-narrator.json` and `00_Project_Control\Architecture\USER_OVERRIDES.md`.
- The selected reference, conditioning transcript, corpus and audition are under `05_Assets\Reusable_Audio\SampleAudio_Narrator_v1`. The exact decoder path and checksums are in the [profile snapshot](../assets/voice/sample-audio-narrator-v1.json).
- The 2D implementation lives in `02_Source_Code\Audio_Engine\reference-narration.mjs`, `reference_voice.py` and `voice.mjs`. Historical scopes and alternatives are in `01_Knowledge_Base\11_Voice_and_Audio`.
- The wood frog test (`../projects/wood-frog-15s/SCRIPT.md`; historical file unavailable in this installation) demonstrates handoff from the recorded Qwen narration to word anchors, three.js shots and a 48 kHz final mix.


## Open issue: cracking and unstable delivery

The user reported occasional cracking, robotic tone and unstable voices. **The current handoff authorizes thought-sized assembly for new episodes. Source cracking remains unresolved; preserve the pinned narrator, decoder, reference and approved profile while diagnosing an audible interval.** This is not recorded as fixed. A previous Windows memory-allocation failure prevented model loading; it does not by itself explain an artifact in an already generated recording.

The [read-only screening](../assets/verification/2026-11-22/final-narration-screening.json) covers the five current source narration WAVs. It found no nonfinite or full-scale samples and no internal quiet interval longer than 150 ms at the recorded threshold. Pulse and ASR differences are candidates for listening, not diagnoses. Four speech packets remain provisional. The user listened to the original scale ending and confirmed that it ends at “a meaning”. The recognizer-only closing phrase was removed from derived timing/caption data; raw recognizer output is preserved and the narration audio is unchanged. See the [exact listening record](../assets/verification/2026-11-22/scale-caption-ending-listening-review.json).

For the later investigation, identify an actual audible interval, then compare the unchanged source WAV, the mixed PCM and the decoded final MP4 at matched listening level. If the defect is already in the source, inspect generation/conditioning, segment boundaries and the pinned decoder path. If it appears later, inspect mixing, resampling, encoding and playback. These are diagnostic branches, not established causes. Preserve original files and configuration hashes, and change only the responsible stage after a specific diagnosis. New thought-sized takes use the existing approved synthesis route; they do not establish a repaired model or decoder.

When a recognizer reports words with zero duration or a suspiciously compressed phrase, flag them for actual listening. Do not treat valid nonnegative timestamps or a high token probability as proof that the words were spoken. Preserve the raw audit and record each human correction with its exact source-audio hash before regenerating captions. This scale correction is a transcript/caption repair, not a narrator-model intervention.
