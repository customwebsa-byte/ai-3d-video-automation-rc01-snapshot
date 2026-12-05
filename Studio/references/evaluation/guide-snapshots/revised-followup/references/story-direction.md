# Directing a Short from a broad idea

[Research findings and the six-transcript analysis](research/shorts-direction-research-2026-11-19.md) preserve the investigation and its evidence limits. The rules below apply those findings with the latest [user decisions](production-decisions.md).

Use this reference before final narration when the user gives a topic and leaves the scenes to the studio. Develop the shot decisions autonomously in the episode's `SCRIPT.md`. Build a 50–70-second story with continuous fast, clear narration. Fit the necessary demonstration and payoff within that range.

## Write the visible answer first

Write the viewer's question, the sourced answer, and the final image that demonstrates it. Choose a structure suited to the subject. A mechanism can use prediction → demonstration → explanation. An incident can use ordinary condition → disruption → attempted response → consequence. A comparison can hold one variable constant while changing another. Link each consequence to its cause. Compress connective activity that adds no uncertainty, meaning or progress.

Sketch two opening treatments before selecting one. Specify the first readable subject, the first visible change and the first spoken thought. Show evidence of the unusual premise early. A compelling static image can already raise a question. Avoid spending the opening reciting a condition that the picture has already established.

Use this table in `SCRIPT.md`, one row per change in understanding. A paragraph can contain several rows and a continuous shot can contain several actions.

| Spoken thought and factual source | Visible before-state → action → after-state | Viewer question and answer | Cue and timing | Focal handoff and camera | Why this duration earns attention |
| --- | --- | --- | --- | --- | --- |
| Write the actual line | Name what changes on screen | Deliver a small answer and name the next uncertainty | Scratch seconds first, checked frames later | Identify what the eye follows and where it lands | Track an outcome, compare states or anticipate an imminent consequence |

A camera move needs something to discover or emphasize. Water, bobbing and caption changes can accompany a stalled story. At roughly 2–3 seconds, ask what the viewer has learned or seen change. Treat that interval as a review prompt. Give a longer hold a clear purpose, especially for a mechanism or a comparison.

## Choose the handoff

Use a hard cut for instantaneous contrast, match an ongoing action to preserve continuity, reframe quickly to discover something nearby, or travel continuously to explain a spatial relationship. For a warp, whip or foreground wipe, identify the entry, visual anchor and readable landing. Settle before a detailed label or comparison. Tune acceleration and travel using the motion reference after choosing the action. An 18–40-frame glide describes a move's duration and says little about how long to wait before starting it.

Use a scratch read for the opening proof. Once the sequence reads, generate the approved narrator, align the words and resolve exact frames. Review visible mechanisms close to their explanatory phrases. Allow a short breath when the viewer needs to compare states. Changes to the narration require timing lock and a new boundary review.

## Selected camera reference

On 22 November 2026 the user selected the **brisk** continuous-flow sample, whose principal travel lasts 22 frames (about 0.73 seconds at 30 fps), and **A — bright neutral** lighting. These are the baseline for new productions. The sample's repeated 1.5-second handoffs isolate speed for comparison; they are not a production timer. Author actual handoffs around the action and narration. Reserve a controlled viewing interval for a mechanism, expression or necessary label, then carry attention onward.

The supplied `I Have Nine Steps Left 🔢 [S9L8mMP3ll0].mkv` was decoded across all 8,540 frames at 60 fps, about 142.33 seconds of picture. Frame-to-frame tracking and transition candidates were checked against half-second overviews and consecutive-frame transition sheets. The analysis covers every frame computationally; visual inspection used those sheets and selected consecutive frames. Image tracking measures visible image motion, not calibrated 3D camera angles or physical speed. A lost track during a whip does not prove a cut.

| Reference passage | Observed direction | Apply to a new topic |
| --- | --- | --- |
| 1–3 seconds | Viewpoint changes between the people, rooftop and street with large perspective changes | Travel through the world to connect cause, actor and consequence |
| 11–14 seconds | Pull up to establish the square, then return to the relevant people and ground | Use a wide reveal to explain geography and land on the evidence |
| 18.5–22 seconds | Redirect attention toward the rule sign and the person associated with the next thought | Reframe onto the object that answers the spoken question |
| 36–42 seconds | Travel along the street to a window, then down toward the marked ground | Link nearby subjects with a readable spatial path and a banked turn |
| 100.5–104 seconds | Turn from the main pair toward the window and its character action | Let action motivate a new camera target |
| 110–119 seconds | Rise with the characters above the square and change viewpoints around their interaction | Couple camera travel to actual actor movement |

There are clear hard cuts at approximately 29.583 and 137.783 seconds. The latter separates the threatening creatures from the person at the window. Other rapid changes are whips, foreground occlusions or state changes; the candidate list is not a complete cut count. The sample illustrates continuity as an editorial effect, not a claim that the entire video is one literal camera take. Do not infer a retention guarantee from this example.

For each camera handoff record the current subject, next subject, action cue, travel start, arrival frame, world-space path, look target, field of view, roll, readable landing and any cut reason. Preserve a recognizable actor, prop, motion direction or landmark during a large reframe. Use the same world and geometry across linked beats where the story permits. Reserve cuts for useful time changes, contrast, distant locations or a clearer action handoff. Avoid adding cuts just to satisfy a fixed interval.

The reusable `scripts/action-camera.ts` exposes `directedCamera(frame, keys)` for episode-authored world-space paths. Keys contain frame, pos, look, fov and roll; optional travelFrames and delayFrames tune the incoming travel. Default main travel is 22 frames, with residual drift connecting the poses. Assign the rendered camera before World.update calculates visibility, shadows and character orientation. A camera reframe and an actor action must be authored and verified separately. A static character surrounded by an orbit does not establish acting.

The old limited-arc proof travelled about 18 degrees over eight seconds. Its slowness came from the selected path and duration. The retained renderer already supports tracking, rolls and camera changes. The new interaction proof uses the selected brisk path; its bridge coordinates are a fixture, not a camera path to copy into every subject. Analysis evidence and the user's selection are recorded in `motion-reference-analysis.json`.

## Worked direction examples

### Ocean teleport

The previous ocean master waits until frame 124 (4.13 s) to leave the pier although “teleported” starts at 0.50 s. The cut follows the later phrase “everything goes dark”. This repeats setup before showing the premise.

Try the scratch line “What if you teleported here?” Start with the orange figure and waterline readable. One treatment cuts directly to the same figure in a trench beam on the verb. A second starts pulling back at frame 8, crosses the waterline during frames 15–29 and settles on the matched figure during frames 30–44. These frame values are experimental starting points at 30 fps. Depict the camera's passage as an illustration of depth. Keep the person's disappearance instantaneous so the sequence reads as teleportation.

Continue with depth → pressure acting inward → air-space compression → the same pressure outside a protective hull → ordinary air inside. Carry inward arrows from the figure into the diagram, then match a circular diagram to the submersible porthole. Give the before/after comparison enough time to read. Preserve the episode's distinction between sourced pressure physics and hypothetical teleportation effects. Check any new scientific claim before using it.

Compare the early cut and descent with the same scratch narration, destination and preview length. Ask first-time viewers what happened before showing the other version. A viewer describing a long fall identifies a concrete problem in the descent. Test 8 versus 15 frames of opening hold only after choosing a transition. The original master provides historical context, while the two revised proofs isolate the transition choice more closely.

### Wood frog

Start on a recognizable frog beside a visible ice boundary. Raise the question of how a frozen frog survives. Show the consequence of freezing, then reveal the protection mechanism in a readable close comparison, and return to the same frog as it revives. Verify the biological details before scripting. Use a close reframe into the mechanism if it helps the explanation. Choose the first event from this story's question, and derive its timing from a scratch read. The ocean's descent and frame values serve a different scene.

## Evidence and audience review

YouTube's product-team interview presents creator advice to earn attention within the first second and develop concise moments. It gives a useful opening objective, with no controlled threshold for a 0.25–0.50-second hold. [YouTube interview](https://blog.youtube/creator-and-artist-stories/youtube-shorts-deep-dive/)

Film-viewing experiments support maintaining recognizable action across changes in viewpoint. Camera-edit experiments studied attention and encoding in television. Apply these as reasons to preserve clarity and motivate changes. A universal cut interval or guaranteed Shorts retention lift goes beyond those outcomes. [Continuity experiment](https://doi.org/10.1111/j.1551-6709.2011.01202.x) · [Editing-rate experiment](https://doi.org/10.1207/s15506878jobem4401_7)

Causal connections between events predict recall in narrative experiments. Curiosity experiments support meaningful questions followed by answers. Use these principles to build an understandable progression with partial payoffs. Their outcomes concern memory rather than a promised view count. [Narrative memory](https://www.nature.com/articles/s41467-022-31965-2) · [Curiosity experiment](https://doi.org/10.1111/j.1467-9280.2009.02402.x)

Use music and effects to mark meaningful changes while keeping speech clear. Invite honest predictions where a payoff answers them. Intentional factual errors and disguised audience comments undermine a truthful demonstration. Creator claims of guaranteed virality, ideal audience-age pacing and fixed percentage targets need direct evidence before becoming studio defaults.

After release compare similar topics, lengths and traffic sources at equal time since publication. Record feed exposure, stayed-to-watch, engaged views, average duration and percentage viewed. Inspect the opening, landing, mechanism and payoff timestamps. Spikes can reflect interest or confusion, and dips can reflect skipping or leaving. Combine the graph with the actual sentence and picture. Some automatic key-moment highlights require 60 seconds and 100 views. Ordinary upload comparisons remain observational. [Discovery signals](https://support.google.com/youtube/answer/11914225?co=YOUTUBE._YTVideoType%3Dshorts&hl=en) · [Metrics](https://support.google.com/youtube/answer/12220281?hl=en) · [Retention guidance](https://support.google.com/youtube/answer/9314415?hl=en)

## Timing route in the current installation

For a new episode, author direction.json and run `scripts/lock-direction.py <episode>` after final word alignment. It atomically writes src/direction.json containing timing, action landmarks, audio decisions, shot ranges and animatic props together with hashes of the narration, source plan and checked words. Supply this packet to the animatic renderer with --props. The directed audio adapter consumes the same packet and rejects stale narration, source direction or word timings. A repeated lock reproduces the same content.

The source contains topic, fps, events, beats, optional actions and audio. Each event specifies exactly one frame or phrase anchor, optional offsetFrames and a one-based occurrence for repeated phrases. Each beat uses an anchor, purpose, narration and the camera/staging fields needed by its preview. Beats start at zero and increase strictly. Actions identify actor, target, purpose and start/contact/effect/end event names in that order. Audio cues name those same events. Music may omit endFrame to resolve to the narration endpoint. The compiler enforces a real 50–70-second mono PCM16 narration file at 48 kHz and ordered word timings. It does not create silent padding to meet the duration.

Use the locked direction packet for new directed episodes and derive shot ranges from packet.shots. The authored story.ts route remains available for the original bridge and existing callers. The earlier shared-cartoon finish.py and picture_plan.py are absent in the current installation, so their former commands require recovery before use. Retain older episode receipts as historical evidence. For a new episode record shot ranges, visual events, camera paths, overlay timing, SFX event names and music intensity on one frame timeline. Align this timeline to the checked narration words after the animatic proves the opening.

Use zero-based frames and half-open shot ranges. Give each event an action, purpose, focus and narration anchor. A transition needs source/destination framing, start/end and the intended handoff. Mark intentional flashes in the QA manifest. Recheck event timing after a retake. Couple audio event names to the same resolved visual events using [audio direction](audio-direction.md).

### Shared 3D camera and actor plan

For a new world, author each beat's `camera.world` with `pos`, `look`, `fov` and `roll`. The same locked poses drive the perspective animatic and the scene through `cameraFromPlan(frame, packet.plan, actors)`. Set incoming `travelFrames` (normally 22) and `delayFrames` (normally 5). Legacy packets retain the previous hold-and-handoff behavior exactly. New episodes select inspection-v1 and author departures as specified below. A short interval uses its authored departure and available handoff frames. An opening can additionally specify `worldStart` and `openingArrivalFrames` for its first move. Keep all world camera poses in the source direction file; a world camera plan requires one for every beat.

Use `worldBoxes` for low-cost 3D staging: each has label, center and size as three-coordinate arrays. The retained `DirectionAnimatic` also supports older flat boxes; a plan with world poses uses perspective, roll and near-plane clipping. Inspect a moving preview, not only endpoint stills. This projection is a conservative staging proxy and leaves material, facial and fine-contact review to the scene proof.

An action can include `motion` with kind `linear` or `jump`, from/to world positions, optional arcHeight, fromYaw, toYaw and turnFrames. Its contact and effect event names delimit world travel. `motionStatesAt(frame, packet.timing)` supplies deterministic position, facing and travelled distance. Use the same state for the rendered actor, its staging box and any camera that follows it. A box can name its actor. A camera can name `followActor` and set `orbitWithActor` when its authored poses should turn with that actor. The frog test uses this shared route for its turn and jump; its previous and current camera functions were compared across all 1,906 frames.

These controls supply reusable motion, not a universal library of finished actions. Stage the limbs, expressions, prop contacts and consequences required by the story. The compiler checks pose dimensions, lens values, positive staging sizes, movement endpoints, landmark order and actor references before publishing a new packet. A failed lock leaves the previous packet intact.

## Keep the animatic connected to sound

Pass timing and audio with plan to scripts/direction-animatic.tsx. The current overlay follows actual cue IDs, priorities, event frames and score energy rather than only generic sound notes. Preserve those fields in a derived verification packet. The history and mechanism verification packets sample their actual production camera paths; their one-frame rows are generated QA data, not a requirement to author a story frame by frame. Approximate boxes do not establish fine contact or obstruction clearance.

Use the existing directed-audio export route to attach the current mix to the animatic. Review action, camera, speech, cue timing and music development together before committing to a full scene render. The five worked SCRIPT plans link narration to visible progression and actual event decisions. Their opening alternatives were consolidated after the existing recordings; they are not evidence of a prospective A/B experiment. For the next original story, compare openings and make this plan before locking final narration.

## Inspection camera contract

Select `"cameraMode":"inspection-v1"` at the top of source direction.json. Each beat keeps its arrival pose in `camera.world`. Add `camera.inspectionTarget` naming the object the viewer follows, and `camera.departure` with `pose` (pos/look/fov/roll) and `at`. An `at` anchor accepts a frame, phrase/occurrence/offsetFrames, or event/offsetFrames. The final beat uses `{"end":true}` to resolve total−1 after voice alignment.

~~~json
{
  "frame": 0, "purpose": "Follow the hand into the working mechanism",
  "narration": "One hand moves back and forth.",
  "camera": {
    "world": {"pos":[-2,2.6,5],"look":[0,1,0],"fov":43,"roll":0},
    "inspectionTarget": "handle and operator",
    "departure": {"at":{"event":"compression","offsetFrames":-22},
      "pose":{"pos":[-1.5,2.4,4.6],"look":[0,1,0],"fov":43,"roll":0}}
  }
}
~~~

The compiler resolves `at` to departure.frame. Require arrival < departure < next arrival, and final departure = total−1. The first arrival includes worldStart/openingArrivalFrames when present. Interpolate arrival to departure through the explanation, then departure to the next arrival. Choose departure roughly 22 frames ahead of the next arrival for the selected main travel, adapting to short beats. An identical pose requires a meaningful `holdReason` describing the visible state change or comparison. `camera.cut:true` on a destination samples it at its arrival and emits a planned discontinuity.

Follow poses are local to followActor; orbitWithActor rotates that local space by actor yaw. Supply `actorsAt(frame)` when calling cameraFromPlan across different follow spaces so each endpoint is transformed at its own time. The production template and perspective animatic do this. Inspection evaluation is deterministic for out-of-order frame requests. Old packets without cameraMode keep exact prior playback.

### A worked pump treatment

Start with handle and outlet together: “One hand goes back and forth. The air keeps going one way.” Compare an outlet-first close-up; select the wide contradiction because it identifies input and output. On “Pull up”, track the piston to the inlet opening. On “Push down”, keep the inlet on the same side as it seats. Follow one marked pocket through the outlet, then return to the handle with that pocket still beyond the flap. End when the viewer can predict the next state. Mark enlarged valves and illustrative spacing. Attach primary sources and physical conditions before using these proposed words in a final script. This treatment demonstrates direction choices, not new physics evidence.

Write the subject and verb early. Define a technical term by the action it changes. Remove a clause that only repeats the previous picture or advertises the next explanation; preserve qualifications that change the claim. Keep the same unit visible in a scale comparison and follow the same person or object through a historical consequence.

## Source plan handoff check

Start from the [complete source example](../assets/remotion-starter/direction.example.json), which the compiler tests as a whole. Keep descriptive set/acting notes in SCRIPT.md or explicitly marked custom implementation notes. A descriptive field alone does not add renderer behavior.

Every source event and beat has exactly one `frame` or `phrase` anchor; an event-name reference is supported inside departure.at, not as a beat/event anchor. Phrase anchors quote words actually present in the intended narration, and repeated phrases specify occurrence. Resolve timing again after recording; estimated frame numbers stay provisional.

Use actions for contact or authored root motion. Name actor, target and purpose, and four existing events in strict order: start < contact < effect < end. For an actor already holding at frame zero, set `initialState:"holding"` and start = contact = 0, then effect < end. Other coincident landmarks need a different event plan. Camera changes, valve states, geometry comparisons and labels can live in events/beats and scene code; they need no dummy contact action. Omit optional turnFrames when no timed turn is needed; when present it is a positive integer. A still actor can use an empty actions array.

~~~json
{
  "actor":"operator", "target":"lever", "purpose":"Operate the lever",
  "start":"reach", "contact":"grasp", "effect":"pressed", "end":"settled"
}
~~~

Before handing off the text plan, check these source constraints against the example. The final lock still requires actual 48 kHz narration and checked words. Its diagnostics identify the failed stage; the producer corrects routine source errors and relocks, preserving the previous packet. The first medium-reasoning evaluation found schema errors even in fluent plans, so prose quality and valid JSON are separate from a valid production lock.
