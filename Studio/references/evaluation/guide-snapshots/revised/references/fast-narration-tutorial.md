# Narrate a fast-paced short

Historical short examples below demonstrate the narrator workflow. New production defaults remain 50–70 seconds under SKILL.md. Missing historical audition files are not current acceptance evidence.

Use this workflow for a brief such as “Create a thirty-second science Short about how a wood frog survives freezing.” The [3D video instructions](../SKILL.md) route generated short-form narration here automatically. Use the approved Whale Fall Retake (`../projects/whale-fall-audio-forensics/Whale-Fall-Retake-15s.wav`; historical file unavailable in this installation) as the sound reference and the original Whale Fall read (`../projects/whale-fall-voice-test/original-workflow-extended/voice/voice.wav`; historical file unavailable in this installation) as the pace reference.

1. **Write a connected script.** Open on the surprising fact, move briskly through the explanation, and give the payoff one or two words to stress. For example, let the setup lead directly into “but this one whale,” then land “decades.” A shot change can happen under continuous speech. Put acting notes in the script or delivery field. Use spoken words and natural punctuation in the synthesis text.
2. **Use the approved profile.** In a new episode folder, save a version 2 voice-request.json with profile sampleaudio-fast-short, a maxAudioSeconds budget, and stable segment IDs for complete spoken thoughts. Keep a contrast, number, name or payoff together; use a connected read as a comparator when assessing joins. List a small set of seeds when auditioning alternatives. The profile uses SampleAudio Narrator, the pinned Qwen Base model and reference, the 48 kHz decoder, and the light EQ from the approved clip. The Base route uses the actual text and reference to shape delivery. Delivery notes guide writing and selection.
3. **Audition and select.** Run audition and review, compare the approved 48 kHz decoder WAVs in passage context, and set takeSeed for each selected thought. Select for understandable consonants, complete word endings, stable mic distance, clean transitions, and connected momentum. Inspect any long quiet range or pulse before selecting. When a phrase needs a retake, generate the thought around it so the onset and ending have context. Start a fresh audition for a text or seed-list change.
4. **Check the assembled result.** Run generate and align. Read voice/pacing-audit.json and review the flagged times in voice/voice.wav before locking picture. The report measures quiet on the actual WAV and supplies nearby words. For joins it shows the requested pause, inserted silence and the larger quiet range around the join. The fast profile starts joins with zero added pause. If the scene earns a longer break, document the reason in pauseReason on the segment before it, or in the episode script for a natural pause within a take. If a word edge is uncertain, retake the connected phrase. A detected pulse can be part of speech, so check it in context.
5. **Fit the picture to the voice.** Use the checked word times for captions, cuts and effects. Keep an intentional visual payoff at the end where useful. Use outputSeconds only for a separate end hold when an exact preview length is needed. Read the reported trailing quiet and editorial end hold as separate values. If the speech itself is too short or too long for the brief, revise the script or select another take.

From the 3D studio folder, replace my-episode with the episode folder name.

~~~powershell
node scripts/voice.mjs check
node scripts/voice.mjs audition projects/my-episode/voice-request.json projects/my-episode
node scripts/voice.mjs review projects/my-episode/voice-request.json projects/my-episode
node scripts/voice.mjs generate projects/my-episode/voice-request.json projects/my-episode
node scripts/voice.mjs align projects/my-episode/voice-request.json projects/my-episode
~~~

The take review can retain a native 24 kHz decode for a controlled comparator; the production profile keeps its approved decoder. Use the approved decoder for this profile. See the [request example and handoff details](voice.md#direct-the-performance-before-synthesis).


The worked 30-second wood frog example (`../projects/wood-frog-narration-30s/README.md`; historical file unavailable in this installation) records the plain brief, the final script, the selected 30-second take and the pacing check.

Before selecting the final take for a broad idea, develop and prove the [line-to-picture plan](story-direction.md). Use a scratch read to remove duplicated setup and establish the first visible action. Resolve authored picture anchors against the checked final words and review the resulting handoffs.

## Thought-sized audition example

~~~json
{
  "schemaVersion":2,"profile":"sampleaudio-fast-short","maxAudioSeconds":15,
  "segments":[
    {"id":"intake","text":"Pull up. One flap opens and air slips in.","seeds":[1004,1104],"takeSeed":1004},
    {"id":"outlet","text":"Push down. That flap shuts, and the other one lets air out.","seeds":[1004,1104],"takeSeed":1004}
  ]
}
~~~

This is a short audio-only audition, not a full episode packet. New production voice must meet the compiler's 50–70-second contract. Run check → audition → review → generate → align. The wrapper uses AI_2D_STUDIO_ROOT or the sibling studio for approved reference assets and synthesis. The assembler checks source hashes, uses a 12 ms trim guard and up to a 4 ms fade within available quiet margins, concatenates once at 48 kHz and masters the whole passage. Zero added silence still permits a natural breath. Select adjacent takes together. If the voice restarts across a join, move the boundary or retake both sides as one thought.

For an audio-only comparison, hold text, reference, profile and playback level fixed; randomize connected versus thought-sized labels and listen to the whole passage. Record timestamps for crackle, cut consonants, pitch resets, intelligibility and continuity. Repeat different rhythms before claiming an optimal boundary policy. The user's experience supports this default audition; a controlled optimal duration is still unmeasured.
