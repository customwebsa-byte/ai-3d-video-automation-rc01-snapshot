> Historical baseline evidence. For the current production handoff changes and checks, read [production handoff status](production-handoff-status.md). Original recorded output acceptance keeps its original scope.

# Local verification

Current checkpoint: 22 November 2026. Read the [implementation and evidence report](implementation-verification.md), [current user decisions](production-decisions.md), [source and render receipt](../assets/verification/2026-11-22/render-receipt.json) and [quality results](../assets/verification/2026-11-22/decoded-qa.json). The five full-length tests use the selected look, real narration and a shared picture/audio timeline. Their previews are 540×960; production compositions remain 1080×1920. Publication approval and deferred narration work are stated separately in the report.

Verify this recorded revision with `Dependencies/VideoAnalysis/python.exe scripts/verify-kb-release.py`. A mismatch means the recorded acceptance is stale and the affected proof needs review.

## Historical verification notes

The notes below describe earlier states, including unavailable legacy dependencies. They are retained as history and do not replace the current checkpoint.

Current-state audit, 19 November 2026. The shared-cartoon sources and several episode folders referenced by historical checks below are absent in the current installation. Those checks describe the earlier state. The runnable starter passed its TypeScript check during the current audit. The new directed-audio adapter passed a technical 60-second synthetic-carrier fixture for priorities, event timing, stem export, headroom and rights rejection. Realistic-source listening, adaptive music, cross-topic animatics and full production acceptance remain pending.


## Story direction and authored timing, 19 November 2026

The main skill, agent entry, production guide, narration guide and review checklist now route broad ideas through the line-to-picture workflow in [story direction](story-direction.md). Its ocean and wood-frog examples demonstrate different scene decisions. The proposed camera treatments remain candidates for an episode proof.

The shared-cartoon lock accepts optional picture-plan.json through picture_plan.py. Verification used a temporary copy of the real ocean beats, checked speech audit and WAV with the QwenTTS Python runtime. The legacy lock reproduced the existing timing and shot manifest exactly. The documented early teleport plan resolved both the depth shot and teleport event to frame 15, emitted a four-frame transition and inclusive QA range [15,18], and reproduced timing, shots and receipt byte-for-byte on a second lock. A missing phrase raised an error before generated artifacts changed. Additional checks covered ambiguous phrases, selecting a repeated phrase by occurrence, negative offsets, invalid frame types, out-of-range anchors and conflicting anchor forms. Local links in the root skill and maintained references resolved.

These checks verify planning integration and timing resolution. A new episode must still render its authored camera actions and pass the picture, sound and audience review described in story direction. Retention gains require audience evidence from released episodes.

The starter typechecked and rendered frames 22–51 through Edge with ANGLE, using Node.js 24.22.1 and Remotion 4.0.540. The [proof clip](../assets/verification/bridge-proof.mp4) decodes as 30 H.264 frames at 540×960, 30 fps and 1.000 s. [Sampled proof frames](../assets/verification/bridge-proof-contact.jpg) show the actors, rail parallax, world ink and defocused town over the opening push. The [golden-hour still](../assets/verification/bridge-golden.jpg) tests the 1440×2560 scale at frame 1375.

Frame QA flagged no black, white, frozen or popped frames in the proof and found an intentionally appended freeze in a separate test. The shot table export recovered the 15 bridge ranges and planned transitions. The proof used procedural vegetation and was rendered silently. Full-length output, optional kit dressing and the narration and music mix require episode-specific verification.

The 15-second wood frog test (`../projects/wood-frog-15s/README.md`; historical file unavailable in this installation) verifies the shared narrator's cached audio, word-to-shot handoff and a timed, mixed export.
