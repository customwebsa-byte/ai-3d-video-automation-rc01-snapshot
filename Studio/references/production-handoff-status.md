# Production handoff implementation - 23 November 2026

Implementation began on 22 November; the complete source-page audit and final reconciliation were performed on 23 November.

The entry files dropped from 1,129 to 566 whitespace-delimited words (49.9%); this is not a tokenizer measurement or evidence of better model performance.

The active knowledge base implements the handoff's director, camera, starter, narration-entry and storage changes. The baseline was c7c9ca5eb670: all 495 recorded hashes matched before editing. The original release, narration, recognizer output, episodes and preferences are preserved. This report concerns knowledge-base engineering; no episode was published.

## Changes and exact routes

| Handoff work item | Implementation |
| --- | --- |
| One short director entry | [AGENTS](../AGENTS.md) points to [SKILL](../SKILL.md). Stages save sourced answer, two openings, causal beat rows, thought-sized takes, locked packet, scene and reviewed export. [Story direction](story-direction.md) includes the pump treatment and actual adopted schema. |
| Purposeful inspection and final landing | [Shared camera](../assets/remotion-starter/src/studio/action-camera.ts) supports cameraMode inspection-v2 with continuous travel, departure.at/pose, inspectionTarget, holdReason and destination cuts. It reads earlier inspection-v1 packets with their original timing. [Compiler](../scripts/lock-direction.py) resolves frame/phrase/event/end anchors and preserves the previous packet on failure. Root scripts re-export the canonical starter implementations. |
| Pump adapter | [Retained timeline](../fixtures/direction-regression/mechanism/timeline.ts) accepts an optional inspection plan. Its renderer passes that plan. The default remains the historical route. New [pump source](../fixtures/direction-regression/mechanism-inspection/direction.json) and [scale source](../fixtures/direction-regression/scale-inspection/direction.json) supply event/phrase-anchored departures. Each variant has its own unchanged recording/audit copy and was compiled with lock-direction.py --preview. The [pump](../fixtures/direction-regression/mechanism/inspection-packet.json) and [scale](../fixtures/direction-regression/scale/inspection-packet.json) comparison packets are byte-exact copies of those compiler outputs. |
| Reachable independent episode | [create-episode.py](../scripts/create-episode.py) creates an independent copy with a distinct composition ID, local locked packages, editable SCRIPT and source direction. [Root](../assets/remotion-starter/src/Root.tsx) registers DirectedEpisode alongside BridgeShort and consumes packet props. [DirectedEpisode](../assets/remotion-starter/src/studio/DirectedEpisode.tsx) uses packet timing, the selected light/shader module set and ink/lens/bloom/daylight post chain. |
| Support, setting and contact | [Set layout](../assets/remotion-starter/src/studio/set-layout.ts) supplies units, support, landmarks, working zone, bounds and actual-mesh sightline checks. [Episode set](../assets/remotion-starter/src/studio/episode-set.ts) parents the operator and lever to one support and drives contact and a visible consequence from events. [Production](production.md#set-planning) gives ocean and pump staging decisions. |
| Thought-sized narration | SKILL, production, [fast tutorial](fast-narration-tutorial.md) and [voice guide](voice.md) agree on schema v2, stable thought IDs, approved sampleaudio-fast-short, contextual seed selection, assembly and alignment. A connected read remains a comparator. Existing synthesizer, decoder, mastering profile and original recordings were preserved. |
| Disposable queue | [Fixtures](fixtures.md) retain all seven groups, import/media closure and a supported package junction outside projects. All 399 copied original files were hashed before pointers changed. Current review HTML resolves to retained media. [Archive](../archives/c7c9ca5eb670/assets/verification/2026-11-22/release-manifest.json) preserves all 495 original path/hash pairs, including 164 project entries. The verifier supports current and --historical scopes. |

## Verification

- [Camera and scene checks](../assets/verification/production-handoff-2026-11-22/camera-and-set-tests.json) compare every output frame of all five fixtures: 9,072 camera poses preserve position, target, FOV and roll exactly, including the history cuts and source-clock route. New tests exercise arrival 0, departure 93, arrival 120, short beats, random access, follow-to-world transforms, cuts and invalid departures.
- The matched original pump longest exact-pose interval is 6.10 s; the scale interval is 12.83 s. Their authored inspection variants have zero identical adjacent poses. The scale closing projections preserve the original Earth marker and both Sun-diameter endpoints. These measurements establish camera behavior, not a perceptual improvement.
- [Projected-motion diagnostics](../assets/verification/production-handoff-2026-11-22/projected-motion.json) also inspect translation and apparent size at 540×960, avoiding offscreen/behind-camera landmarks. A first draft moved too little and was revised. The former pump hold now spans 23.02 px of landmark displacement and the scale ending 81.38 px. At a diagnostic threshold of 0.05 px/frame the longest low-motion intervals are 1.00 s for the pump and 1.63 s for scale; the receipt includes the spoken line and focal object for review. This threshold is a diagnostic choice, not a universal acceptance limit.
- [Compiler checks](../assets/verification/production-handoff-2026-11-22/compiler-tests.json) exercise eight invalid plans, opening/event/phrase/final anchors, repeated locks and failure preservation. Synthetic silent audio tests only the file/timing contract. The compiler no longer imports a synthesis/audio-library package merely to write JSON.
- The starter and all active fixture entry points typecheck. A fresh copied HandoffPilot installed with npm ci, typechecked and listed alongside BridgeShort at 1080×1920, 30 fps and 1,800 frames. The default packet is a labelled, unvoiced layout example, not a finished episode.
- The set test sweeps 1,800 camera frames, lens position/near corners and an actual-mesh grip sightline. Intentional penetration and occlusion fixtures fail as expected. Shared support transforms preserve local contact and foot height. Rendered [opening](../assets/verification/production-handoff-2026-11-22/layout-opening.png), [contact](../assets/verification/production-handoff-2026-11-22/layout-contact.png) and [final](../assets/verification/production-handoff-2026-11-22/layout-final.png) stills confirm the drawing and world/post pipeline are reachable, with the lever and indicator changing state. Three stills are not a full moving-acting review.
- [Upstream preservation](../assets/verification/production-handoff-2026-11-22/upstream-preservation.json) accounts for all 98 pinned originals, active paths and adaptation paths. [Original project check](../assets/verification/production-handoff-2026-11-22/original-projects-preserved.json) confirms all 399 live project files remain unchanged. `verify-kb-release.py --historical --scope all` still verifies the original 495 files.
- The documented analysis/audio environment lacked soundfile and SciPy. Added pinned soundfile 0.14.0 and SciPy 1.18.1 to that separate environment and recorded [audio requirements](../assets/remotion-starter/scripts/requirements-directed-audio.txt). Synthesis packages/model settings were not changed.
- Both isolated empty-queue installations passed: 723 then-recorded current files and all 495 historical files verified in each, with starter/fixture typechecks, React/Remotion/Three imports, 192 local links/media targets and independently installed fresh episodes. [Storage receipt](../assets/verification/production-handoff-2026-11-22/empty-queue-tests.json) records the installation and dependency roots. The current [release manifest](../assets/verification/production-handoff-2026-11-22/release-manifest.json) records reusable files outside the queue; dated manifests remain historical evidence. The storage receipt is excluded from its own input manifest to avoid a circular test hash.

## Complete PDF-page audit

The [page-by-page audit](pdf-page-audit-2026-11-23.md) analyzes all 404 supplied pages: 222 distinct pages plus 182 exact duplicate annex pages. Every page has an interpretation or a verified duplicate mapping. The 70 inventory pages were parsed and compared across all fields, all 98 original Git blobs checked, every public transcript page read with repeated historical continuation metadata reconciled, and all six illustrated handoff pages visually inspected.

The audit caught a caption-style regression in the new generic component. It now uses the retained Arial Bold 52, 5px dark stroke, color, shadow and anchor treatment. Starter typecheck and a [captioned still](../assets/verification/production-handoff-2026-11-22/caption-style-check.png) passed review. Original fixture style, source voice and selected lighting remain preserved. Two changes consisting only of unrelated newline normalization were restored to their baseline bytes.

The PDFs provide enough engineering direction for this KB work but do not contain a complete runnable studio, every raw media source, all external research text, actual audience analytics or unavailable historical auditions. The historical conversation explicitly excludes hidden reasoning/raw tool traces and may contain public-log compaction gaps. Full page coverage does not supply those absent evidence types.

## Missing information and remaining evidence

The handoff supplies enough implementation detail to make the engineering changes. It does not supply the following results, and implementation cannot establish them by inference:

1. The [medium-reasoning evaluation](evaluation/README.md) now records six initial fresh-context runs, a label-blind automated review and three follow-up plans. First revised blind scores were 14/13/14 versus archived 12/11/13 across mechanism/history/scale. All six original source plans failed the assigned compiler contract test; clearer complete-source/action guidance was added. All three follow-up plans pass the synthetic contract lock, with one recorded history correction. This does not establish actual voice timing, human comprehension or general model superiority. Exact serving-model build and per-run token telemetry were unavailable; timestamps include service interruptions and cannot support total-runtime comparisons.
2. A controlled connected-versus-thought-sized listening result. The optimal segment duration and cause of reported source cracking remain unmeasured. The current voice check verifies reference/decoder and model files but reports approvedExampleVerified=false because the old Whale Fall audition is unavailable here. Historical unavailable auditions remain explicitly labelled.
3. Full encoded mix listening for all five historical previews and the remaining timestamped word/caption differences. Four timing packets remain provisional. The user's confirmed scale ending and specific approved fracture/impact recipe remain preserved at their actual scope. Phone-speaker playback, approval of candidate realistic recordings and AI/hybrid sound naturalness remain separate open checks.
4. Continuous rendered perceptual review of newly authored inspection paths, moving actor/support and newly adapted sets. Numerical visibility/clearance and sampled stills cannot establish natural acting, phone-size hierarchy or scene-specific clarity. The original frog correction, scale ratio and absolute music clock remain preserved.
5. Audience outcomes and any retention lift. These require a later authorized publication and comparable metrics. No upload or publication was performed.

These are evidence limits, not missing camera directions the owner must author. The director can continue routine staging and take selection from the documented defaults while leaving unreviewed results provisional.

## Repeatable checks

From the KB root in PowerShell:

~~~powershell
node scripts/test-production-handoff.cjs
Dependencies/VideoAnalysis/python.exe scripts/test-direction-handoff.py
assets/remotion-starter/node_modules/.bin/tsc.cmd --project fixtures/tsconfig.shorts.json
Dependencies/VideoAnalysis/python.exe scripts/verify-kb-release.py --scope all
Dependencies/VideoAnalysis/python.exe scripts/verify-kb-release.py --historical --scope all
Dependencies/VideoAnalysis/python.exe scripts/check-empty-queue.py --destination .cache/a-fresh-empty-queue-check
~~~

Use a fresh destination for the isolated check. It preserves existing directories and never clears the live queue. The test copies regular dependency files and creates its fixture junction inside each staged installation. It runs the current/historical verifiers, typechecks, React/Remotion/Three imports, local link/media checks, and two independently installed fresh episodes with projects genuinely empty.

For the 23 November incident, subsequent production changes and current verification scope, see [the fresh-chat review](fresh-chat-review.md).
