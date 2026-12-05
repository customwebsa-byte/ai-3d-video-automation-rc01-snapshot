---
name: cartoon-3d-shorts
description: Direct a curiosity-driven animated story in a constructed 3D world, from a topic to a voiced vertical Short.
---

# Produce a Short

**Mandatory.** Open inside an event. Tell the story in second or third person for a broad audience, including younger viewers. Respect supplied events, outcome and factual constraints. Use the approved local narration route and deliver complete speech, physical action and an audible payoff. End on the story outcome. Exclude channel outros, audience requests and redundant recaps. The finished picture excludes spoken captions, subtitle tracks, editorial panels, titles and automatic camera-facing text. Build the picture in code and use the approved sound sources in the delivery guide.

**Default.** Work at 1080×1920 and 30 fps. Choose duration to suit the story. Plan consequential actions before detailed construction. Give each transition a visible reason, let the character perform the action and carry attention through its result.

**Conditional.** Use selective defocus, spatial annotations, eligible recorded effects and targeted motion previews when they serve the scene. Preserve provenance. Compare uncertain narration takes in the surrounding passage.

**Discretionary.** Choose the premise, cast, costume, setting, pace, light, camera and ending treatment within the brief. A simple situation can unfold in one place.

From the Studio root in PowerShell, use the installed 3D toolchain for this session with `$env:Path = "$(Resolve-Path Dependencies/Node);$env:Path"`.

1. From this Studio root run `Dependencies/QwenTTS/python.exe scripts/create-episode.py projects/<slug> --id <CompositionId>`. Open the new episode's `SCRIPT.md`. Use the [directing guide](references/story-direction.md#write-the-visible-answer-first) to develop the event, script, visible actions and camera journey before the final narration.
2. For narration, use the [voice workflow](references/fast-narration-tutorial.md). Use checked word timings and the locked direction for the final picture. Use a provisional packet while timing is unreviewed.
3. For the set, cast and camera use the [production guide](references/production.md). Use moving excerpts at the intended framing when contact, silhouette, focus or light needs a closer check.
4. Use the [sound and delivery workflow](references/audio-direction.md) to mix and export. One reviewer watches and listens to the actual encoded MP4 from opening to ending at playback speed. Check how attention transfers during camera moves and cuts, whether the action and reaction stay readable when they matter, and whether sound follows the picture. Record the reviewed export and any unavailable review in the episode notes. Keep artistic acceptance pending if complete playback is unavailable.
