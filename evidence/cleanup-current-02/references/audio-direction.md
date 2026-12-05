# Direct the sound and deliver

Use the audio section of the same direction.json as picture and action. Anchor each effect to a named physical event. Mistiming can occur inside the source clip as well as at its placement. Listen across the event, including the preceding beat, at playback speed. Adjust onset, level and space around speech. Use silence when it carries the result.

Compose music procedurally using a section with recipe.kind `score`, identity, purpose, startFrame, endFrame, gainDB and an event-driven intensity curve. The score uses absolute picture time. Use the existing pad, bass, pluck and percussion arrangements, with mood-appropriate tempo, harmony and energy. All music is code-generated. Use procedural synthesis or eligible licensed recordings for effects. For a hybrid, place separate cues at the same event. Preserve the existing approved impact recipes at their documented scope.

A localRecording cue carries the episode-relative 48 kHz WAV path, SHA-256, creator, provider, sourceUrl, license, licenseVerifiedOn, attribution, usageConditions, commercialUse, status `reviewed` and a listeningReview. Keep the source and credit beside the episode. Shared library promotion requires the owner's decision.

From the Studio root run `Dependencies/QwenTTS/python.exe scripts/directed-audio.py projects/<slug> --picture projects/<slug>/out/picture.mp4`. The adapter writes the verified MP4 and receipt to exports. Preview mixes use --preview. Check the decoded mix for intelligibility, transients, activity around cuts, last phoneme and musical release. Inspect the encoded picture at normal speed. Keep the editable episode in projects until the owner clears it.
