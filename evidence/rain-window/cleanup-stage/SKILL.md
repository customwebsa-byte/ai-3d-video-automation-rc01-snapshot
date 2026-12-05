---
name: cartoon-3d-shorts
description: Direct a curiosity-driven animated story in a constructed 3D world, from a topic to a voiced vertical Short.
---

# Produce a Short

**Mandatory.** Open inside an event. Tell the story in second or third person for a broad audience, including younger viewers. Respect supplied events, outcome and factual constraints. Deliver complete speech, physical action and an audible payoff. The finished picture excludes spoken captions, editorial panels, titles and automatic camera-facing text.

**Default.** Work at 1080×1920 and 30 fps. Choose duration to suit the story. Plan consequential actions before detailed construction. Give each transition a visible reason, let the character perform the action and carry attention through its result.

**Conditional.** Use selective defocus, spatial annotations, music, licensed recordings, local models and targeted motion previews when they serve the scene. Preserve provenance. Compare uncertain narration takes in the surrounding passage.

**Discretionary.** Choose the premise, cast, costume, setting, pace, light, camera and ending treatment within the brief. A simple situation can unfold in one place.

From the Studio root in PowerShell, use the installed 3D toolchain for this session with `$env:Path = "$(Resolve-Path Dependencies/Node);$env:Path"`.

1. From this Studio root run `Dependencies/QwenTTS/python.exe scripts/create-episode.py projects/<slug> --id <CompositionId>`. Open the new episode's `SCRIPT.md` and replace its prompts with the working script and action rows.
2. For narration, use the [voice workflow](references/fast-narration-tutorial.md). Align the final WAV and lock the direction before rendering. Keep uncertain or unreviewed timing in a preview packet.
3. For the set, cast and camera use the [production guide](references/production.md). Render moving excerpts at the intended framing to decide contact, silhouette, focus and light.
4. Use the [sound and delivery workflow](references/audio-direction.md) to mix and export. One reviewer watches and listens to the actual encoded MP4, checks the opening, action changes, cue onsets and ending, and records any inaccessible review.
