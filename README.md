# AI 3D Video Automation Studio

This private advisory snapshot presents isolated reconstruction candidate `b7fa34db3ba4`, prepared on 5 December 2026. The Studio produces curiosity-driven, code-rendered 3D Shorts for a broad audience, with younger viewers in mind. Technical Explainer is a separate project. The candidate is undergoing engineering verification and awaits owner review. The local live Studio remains the production entry.

This README describes the snapshot for advisory review. The candidate's instructions are in [Studio/AGENTS.md](Studio/AGENTS.md), [Studio/SKILL.md](Studio/SKILL.md) and [Studio/references](Studio/references/).

## Where to begin

| Purpose | Location |
| --- | --- |
| Reconstruction status, decisions and resumption | [Reconstruction record](RECONSTRUCTION.md) |
| Governing requirements and revisions | [Requirement register](evidence/requirements.json), [source extracts](evidence/documents/) and [original specification PDFs retained for transfer](evidence/governing-pdfs/) |
| Owner decisions | [Recorded decisions](evidence/owner-decisions.json), [4 December redirection](evidence/guidance-route/owner-redirection-2026-12-04.txt) and [5 December authority clarification](transfer/owner-authority-2026-12-05.md) |
| Episode entry and stage guidance | [Studio/AGENTS.md](Studio/AGENTS.md), [Studio/SKILL.md](Studio/SKILL.md), [directing](Studio/references/story-direction.md), [scene production](Studio/references/production.md), [voice](Studio/references/fast-narration-tutorial.md) and [sound and delivery](Studio/references/audio-direction.md) |
| Implementation | [Shared scripts](Studio/scripts/), [episode template and dependency locks](Studio/assets/remotion-starter/), [Three.js and Remotion scene entry](Studio/assets/remotion-starter/src/studio/) and [fixtures](Studio/fixtures/) |
| Current engineering evidence | [Guidance route](evidence/guidance-route/), [candidate release](evidence/guidance-route/redirection-audio-maintenance-release.json), [release manifest](Studio/assets/verification/reconstruction/release-manifest.json) and [selected validation receipts](Studio/assets/verification/) |
| Historical source and provenance | [Pinned upstream reference and license](Studio/references/upstream/), [upstream consumer trace](evidence/upstream-consumers.json) and [selected archive source for regression comparison](Studio/archives/c7c9ca5eb670/) |
| Recovery mechanics | [Source restore utility](recovery/restore-source.py), [recovered source and runtime evidence](evidence/guidance-route/redirection-recovered-source.json) and [reconstruction record](RECONSTRUCTION.md) |

The ordinary local entry creates an episode from the copy of the Remotion starter in `Studio/assets/remotion-starter/`. It writes a topic-neutral working direction and a short script. The director develops the story, stages action and camera, generates and checks the authorized local voice, and locks the word timings and events. The renderer consumes that lock. The mixer follows the same clock and the episode reviewer checks the encoded film. The documentation and code for each step are in the paths above.

## Checkpoint

The most recent verified release reconciled approval and search for shared recorded effects. The timing and production regressions passed. The local release verifier matched 952 manifest entries and the cumulative rollback archive matched all 50 members. The reconstruction resumes in the December 4 guidance reconciliation, beginning with ordinary subprocess cache destinations and producer-session write protection. Then it continues requirement reconciliation under the December 5 authority clarification. The approved delivery benchmark is Sample A. Acoustic comparisons and owner selection remain open, as do the final integrated guidance audit, fresh-topic ordinary productions and owner release approval. See the [checkpoint record](RECONSTRUCTION.md#current-dependency-and-resumption).

## Snapshot scope

The [transfer inventory](transfer/inventory.json) records included source hashes, omission categories and PDF dispositions. Code, instructions, lockfiles and retained evidence preserve their local relative paths and bytes. Large or private inputs stay local. This includes installed models and voice-conditioning resources, source and benchmark recordings, episode exports and rendered intermediates, runtime and package installations, original recovery archives, host-specific telemetry and unverified reference media. The governing text extracts preserve material from PDFs omitted for embedded media or attachments. Selected current and historical source manifests still refer to files that are present only in the full local installation.

The latest implementation uses local models under `Studio/AI_Models/`, owned interpreters, Node, browser and media tools under `Studio/Dependencies/`, and narrator references under `Studio/assets/voice/`. Their exact identities and setup paths are described in the [model lock](Studio/assets/voice/model-lock.json), [approved voice configuration](Studio/assets/voice/sample-audio-narrator-v1.json), [runtime setup](Studio/scripts/setup-voice.ps1) and [renderer setup](Studio/scripts/setup-render.ps1). The source and documentation support inspection. Local reconstruction and playback need the retained inputs and tools. The archive compare references and the original manifests retain their original evidence scope.
