# Look and review

> Historical look study. For current scene lighting, character treatment and picture review, use the [production guide](production.md) and [delivery workflow](audio-direction.md).

Use the numbers as starting points at the stated scale. Match similar shots before tuning the whole scene. The measured channel targets come from the [style bible and analysis reports](upstream/references/STYLE_BIBLE.md). Bridge settings are reproducible in the starter and encode the author's final creative choices.

For new episodes, the user's 22 November selection supersedes the bridge example's default mood: **A — bright neutral**, with readable filled shadows, neutral character tint and restrained selective bloom. Use the retained daylight sky/grade with `scripts/bright-look.ts`, calling applyBrightNeutral(TONE, CHAR) after World.update. Import TONE and CHAR from the same shade.ts module that the episode's World uses; a copied starter has its own uniforms. Use BRIGHT_NEUTRAL.bloom and bloomThreshold in the retained bloom pass. The selection uses shade RGB 0.60/0.64/0.72, shadow lift 0.05/0.06/0.08, neutral character tint, character shade 0.94 and bloom intensity 0.3 above threshold 1. Keep the existing materials, texture detail, ink and depth pipeline. A story can justify a different time of day; document that choice and preserve facial readability.

| Area | Apply in the new short | Where to inspect |
| --- | --- | --- |
| Character | Use the [default human stick figures](#default-human-characters). Keep eyes legible at phone size. Check a natural start, readable expression and recovery at the intended framing. Verify the final standing posture and keep the planted foot stable. | `toon.ts`, `cast.ts`, [character report](upstream/references/reports/characters.md) |
| Contact and lighting | Start from the selected bright neutral daylight treatment. Anchor feet with contact shadows and preserve detail in sun and shade. For an intentionally golden scene, review its warm backlight and character tint separately. Keep far haze close to horizon colour. | `scripts/bright-look.ts`, `cardshade.ts`, `lights.ts`, `shade.ts`, [lighting report](upstream/references/reports/lighting.md) |
| Materials | Paint seams, chips and grain at material scale. Let brick, plaster, cobble and wood retain distinct local colors and readable dark joins after grading. Use atmosphere and color grouping to send distant scenery back. | `paint.ts`, `build.ts`, [textures report](upstream/references/reports/textures.md) |
| World ink | Detect silhouettes, depth jumps and major creases. Keep lines out of the horizon and arbitrary wall/floor joins. The reference target is about 3 px at 1080 wide. The bridge uses near-black lines about 5.1 px near to 3.3 px far. The cards have their own ink and use the shared `NOINK` layer. | `ink.ts`, [outline report](upstream/references/reports/outlines.md) |
| Depth and grade | Put the front subject's eyes in focus. The bridge starts around 10–16 px far blur at 1080 wide for close and medium shots. Keep establishing shots sharp where viewers need the geography. Preserve non-ink shadow detail. Reserve bloom for bright sources. Run ink in a separate pass before lens prepass → lens main → bloom → neutral tone mapping → grade. Scale pixel-based effects with output height. | `Bridge.tsx`, `lensblur.ts`, `grade.ts`, [depth report](upstream/references/reports/depth.md), [grade report](upstream/references/reports/grade.md) |
| Camera | Start from the selected brisk, expressive travel, then fit the action. Link world-space tracking, turns, height changes and reframes while keeping the destination readable. Shape the travel around the visible action and the transfer of attention. Review the full path, acceleration, focal handoff, occlusion and on-screen scale. Controlled inspection remains useful for a mechanism or label. | [selected camera reference](research/shorts-direction-research-2026-11-19.md#selected-camera-reference), `scripts/action-camera.ts`, `story.ts`, [motion report](upstream/references/reports/motion.md) |
| Sound | Lead with the voice. Use a few distinctive cues for the object and action, with room for a timed stop or impact. Place music and effects behind narration. The bridge mix targeted −15 LUFS integrated and a limiter ceiling of −1.2 dBTP before encoding. Measure the muxed version around the selected target. | `audio/timeline.py`, `audio/mix.py`, [bridge cues](upstream/templates/audio/cues.md) |

## Default human characters

Use the [production cast and contact route](production.md#walk-and-interact) for the reference proportions, seeded identity, single-stroke limbs and attached costumes. Inspect the same person across the intended angles, stopped poses and physical action. Retain the original compact officer examples as [historical fixture evidence](fixtures.md).

## Review the actual shot

- **Look match**. Render the hook, a daylight close shot, a golden shot and a wide. Use the [study frames](upstream/references/frames/) and [contact sheets](upstream/references/sheets/) for comparison. At phone size check whether the first focal subject is obvious, props read in silhouette, the outline is stable, and the highlights and shadows preserve facial detail.
- **Continuity**. Inspect consecutive frames around holds, glides, cuts, and occluders. Check camera start/end aim, any lens collision, the face clear of rails or foreground, feet in contact and eyes remaining in focus. When a canopy or prop blocks the lens, correct the intended line of sight and recheck adjoining shots. Use a short real-time proof to catch overshoot, pops and ill-timed reactions.


- **Post diagnosis**. Use stills with one changed setting to isolate ink, lens or grade. Correct pass order before thickening lines. If cards read as pasted on, check their received light and foot contact together. Check whether a dim cast is a lighting problem or a display-grade problem.
- **Export**. Confirm the number of frames equals the locked timeline and audio runs to the intended endpoint. Inspect detected black/white/pop/freeze windows alongside tagged transitions. Review trailing holds against the narration and intentional end timing. Listen across the mechanisms, joke and ending. Save the reviewed ranges, post settings, any accepted exceptions and the render revision.

Check the whole camera route against the scenery before a full render, including the camera following a moving or turning actor. The upstream build.ts uses sight-line tests when placing decorative vegetation. Apply that obstruction-handling principle in a newly authored world as well. A camera inside a one-sided mesh can see no surface in the color pass while the double-sided ink normal pass draws its interior. A diagonal line or missing foreground outlines may therefore originate in camera/scenery placement. Diagnose with an isolated pass comparison, then move the obstruction or correct the path; preserve the approved ink and lighting. The frog landing test reproduced a lens inside a trunk and resolved it by moving that one tree.

## Review the story in motion

Use [story direction](story-direction.md) to review the encoded opening and complete pilot at phone size. Watch the encoded picture once muted, then with the intended speech and mix. Inspect the first second and the landing after the hook at source cadence. Ask what happened, where the subject went, what question remains and what the ending answered.

For each passage, identify the change in understanding. Review roughly 2–3 seconds without one and either restage, trim or record why the hold earns attention. Camera drift and ambient motion can coexist with a stalled premise. Let a clear comparison settle long enough to read. Reserve a large transition for a meaningful discovery or change. Keep the focal action readable.

Record the proof revision, reviewed ranges, first-view misunderstandings and resulting edit. Keep editorial findings alongside the existing technical checks. Treat audience retention improvements as unverified until comparable audience evidence exists.

For actor-led beats, follow [character actions](character-actions.md). Check anticipation, contact, manipulation and visible consequence at source cadence. Check that a sprite cache key includes changing pose state, the prop follows the hand after contact, and the support foot stays planted.


## Stabilize and review one revision

Use the latest approved character proportions, the selected lighting and camera treatment as the controlled comparison. Improvements to motion must preserve the single-stroke character construction. The reference's internal guide points are not a license to draw visible bone segments or joints. Compare accessories and silhouettes through the entire authored camera range, including changes in which limb is in front.

For each moving proof, record the exact source hashes, rendered artifact hash, reference link, tested frame ranges, technical checks, visual findings and unresolved issues. Finish the render from one unchanged source revision. A source edit invalidates that render's acceptance unless it is rerendered and reviewed. Keep rejected proofs accessible as history but explicitly mark them superseded; they must not become the default style example. The walking project's REVIEW.json records that distinction.

A planted-foot measurement alone does not prove natural walking. A contour overlay alone does not prove a perspective match. A passing typecheck does not prove that an image matches the reference. Require the source/dependency check and the actual rendered visual check before promoting a reusable example. Use stills to diagnose a defect, then check consecutive frames and motion for the resulting correction. Preserve scene continuity and contact while doing so.

## Set and inspection acceptance

Check a meaningful opening change, working hand/valves, moving support and actor, return pan, and final spoken thought. For each long low-motion interval record its narration, focal object, projected movement and reading purpose. Exact pose inequality can be numerical noise; projected landmarks and mobile-size viewing decide whether inspection carries attention. Evaluate scale as well as translation. The camera audit and a pixel-motion detector measure different quantities.

Use actual mesh sightlines after actor motion and camera transforms. Keep cap attachment, near/far hand order, curved silhouettes and foot support visible through front, profile, rear and the opposite side. Existing torso/gait/cap tests apply to the tested outfit and angles; a new accessory or contact needs its own check. Mark source-changed paths and sets as awaiting rendered perceptual review until actually inspected. Existing historical previews remain scoped evidence for their original hashes.
