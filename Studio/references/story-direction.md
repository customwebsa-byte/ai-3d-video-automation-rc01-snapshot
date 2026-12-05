# Directing a Short from a broad idea

Develop the story and the visible actions in the episode's SCRIPT.md. Use the [inspection camera contract](#inspection-camera-contract) when you translate the agreed staging into source poses.

## Write the visible answer first

Write the question the story raises, its answer and the image or action that reveals it. Verify the facts you use. When an imagined premise draws on real facts, make the distinction clear where it affects the story. Choose a structure suited to the subject. A mechanism can use prediction → demonstration → explanation. An incident can use ordinary condition → disruption → attempted response → consequence. A comparison can hold one variable constant while changing another. Link each consequence to its cause. Compress connective activity that adds no uncertainty, meaning or progress.

Compare opening treatments if the first visual event or its significance is unclear. Identify the first readable subject, the first visible change and the first spoken thought. Show evidence of the unusual premise early. A compelling static image can already raise a question. Avoid spending the opening reciting a condition that the picture has already established.

When a sequence needs a more detailed plan, adapt these prompts in SCRIPT.md. A continuous shot can contain several actions.

| Spoken thought and factual source | Visible before-state → action → after-state | Viewer question and answer | Cue and timing | Focal handoff and camera | Why this duration earns attention |
| --- | --- | --- | --- | --- | --- |
| Write the actual line | Name what changes on screen | Deliver a small answer and name the next uncertainty | Scratch seconds first, checked frames later | Identify what the eye follows and where it lands | Track an outcome, compare states or anticipate an imminent consequence |

A camera move needs something to discover or emphasize. Review what the viewer has learned or seen change during a held view. Give each hold a purpose, such as watching a reaction or comparing physical states. Use a glance, an incidental action or background activity when it makes the consequence easier to understand. Give the reveal enough space for the viewer to notice it.

## End on the result

Use the final spoken thought to complete the discovery or consequence. Give the viewer an image or action that lets the outcome register. Time the scene and sound release around the complete last phrase. Let the ending continue while a necessary action or recognition is still developing. Humor, suspense or a seamless loop can serve the outcome when the story calls for them. Use the shared clock to plan the [last picture or sound event](production.md#render-and-keep-the-ending-intact).

## Choose the handoff

Plan a connected camera journey when place and action continue. Choose what the viewer must see in the opening and payoff. For each handoff identify the current and next subject, the motivating event, a recognizable anchor and the framing that lets the next action read. Use changes of aim, height and perspective to reveal relationships. Avoid a pan or pullback that only adds empty space. Let distance, perspective change and inspection time govern the speed. Roughly one to two seconds is a flexible starting point for a reframe. Carry motion through the next composition when it remains clear. Slow down to make a detail readable, and hold when a comparison, action or reaction needs stillness.

A new spoken thought can develop within the same shot. Try a connected view before cutting continuing action. Use a cut for a useful change in time, place, contrast or clarity. For a whip or wipe, preserve a visible anchor and readable landing. Avoid moving so quickly that the subject change reads as an accidental cut. Check that important props, hands and faces stay readable through the path and that the camera clears the scene. Review the full sequence in motion and inspect brief failures frame by frame.

Read the opening aloud to check the first thought and any unfamiliar words. Align the approved narration once the sequence reads. Keep visible mechanisms near their explanatory phrases, and give viewers time to compare states. After a narration change, follow the [revision route](#revise-the-episode).

Tie viewer curiosity to honest questions and visible answers. Use music and effects to support the event and preserve speech. When authorized audience data are available, interpret it against the actual hook, reveal and payoff, comparing similar episodes and traffic. Distinguish public views, stayed-to-watch, engaged views, average viewing duration and retention. Record unavailable evidence and leave causal claims open.

## Lock the shared direction

For a new episode, author direction.json and run `scripts/lock-direction.py <episode>` after final word alignment. It atomically writes src/direction.json containing timing, action landmarks, audio decisions, shot ranges and animatic props together with hashes of the narration, source plan and checked words. Supply this packet to the animatic renderer with --props. The directed audio adapter consumes the same packet and rejects stale narration, source direction or word timings. A repeated lock reproduces the same content.

The source contains topic, fps, events, beats, optional actions and audio. Each event specifies exactly one frame or phrase anchor, optional offsetFrames and a one-based occurrence for repeated phrases. Each beat uses an anchor, purpose, narration and the camera/staging fields needed by its preview. Beats start at zero and increase strictly. Actions identify actor, target, purpose and start/contact/effect/end event names in that order. Audio cues name those same events. Omit the music end to use the end of the locked picture. The compiler checks actual mono PCM16 narration at 48 kHz and ordered word timings. Choose the episode duration to suit the story.

Derive shot ranges from packet.shots. Record visual events, camera paths, changes to [physical labels](production.md#put-useful-lettering-on-the-object), sound events and music intensity on the shared timeline. Keep editorial and diagnostic text in planning or in the review animatic. Align exact timing to the checked narration after previewing the opening.

Use zero-based frames and half-open shot ranges. Give each event an action, purpose, focus and narration anchor. A transition needs source/destination framing, start/end and the intended handoff. Record any deliberate flash or visual discontinuity in the episode review notes. Couple audio event names to the same resolved visual events using [audio direction](audio-direction.md).

### Revise the episode

1. For a new recording, keep the prior voice folder under an unused revision name inside the episode and save its matching request beside it. Generate and align into a fresh voice folder against the current request. Check the words and boundaries for the new WAV. To roll back, restore the matching request and complete voice folder together.
2. Relock after changing the recording, checked words or source direction. Phrase anchors move with the checked speech. Explicit frame anchors stay where you authored them. Recheck affected actions, cuts, cues and the ending. A failed lock leaves the prior packet available for recovery. Only a packet validated against the current inputs can go into delivery.
3. Reuse the checked WAV and word times for edits that leave both speech and its recorded timing intact. Rebuild a picture when its checked packet or visual sources change. The exporter verifies both identities. For a sound-only change, relock and [mix against the verified picture](audio-direction.md#encode-and-review). The ordinary renderer can reuse that picture when its checked visual inputs still match. Plan visible responses to sound through shared events so the scene and mix can follow the same moment. Use a fresh filename for the revised verified export and review the changes in context.

### Shared 3D camera and actor plan

For a new world, author each beat's `camera.world` with `pos`, `look`, `fov` and `roll`. The same locked poses drive the perspective animatic and the scene through `cameraFromPlan(frame, packet.plan, actors)`. New episodes select inspection-v2 and author departures as specified below. Match travel time to the visible action and distance. Archived plans keep their recorded interpolation. An opening can additionally specify `worldStart` and `openingArrivalFrames` for its first move. Keep all world camera poses in the source direction file; a world camera plan requires one for every beat.

Use `worldBoxes` for low-cost 3D staging: each has label, center and size as three-coordinate arrays. The retained `DirectionAnimatic` also supports older flat boxes; a plan with world poses uses perspective, roll and near-plane clipping. Inspect a moving preview, not only endpoint stills. This projection is a conservative staging proxy and leaves material, facial and fine-contact review to the scene proof.

An action can include `motion` with kind `linear` or `jump`, from/to world positions, optional arcHeight, fromYaw, toYaw and turnFrames. Its contact and effect event names delimit world travel. `motionStatesAt(frame, packet.timing)` supplies deterministic position, facing and travelled distance. Use the same state for the rendered actor, its staging box and any camera that follows it. A box can name its actor. A camera can name `followActor` and set `orbitWithActor` when its authored poses should turn with that actor.

These controls supply reusable motion, not a universal library of finished actions. Stage the limbs, expressions, prop contacts and consequences required by the story. The compiler checks pose dimensions, lens values, positive staging sizes, movement endpoints, landmark order and actor references before publishing a new packet. A failed lock leaves the previous packet intact.

## Keep the animatic connected to sound

If you need a low-cost check of staging, render the existing animatic from the episode with `npm.cmd run render -- --animatic DirectionAnimatic out/staging.mp4 --props=src/direction-preview.json`. Use the checked packet instead for a picture-only staging review after timing lock. The animatic reads the same clock, camera and action tracks and labels the actual cue IDs, priorities, event frames and score energy. Use a short range to check a handoff, or the entire provisional packet to attach its mix through the [preview delivery route](audio-direction.md#encode-and-review). Review action, camera and sound together when their relationship is in question. Check fine contact and clearance in the rendered scene.

## Inspection camera contract

Select `"cameraMode":"inspection-v2"` at the top of source direction.json. Each beat keeps its arrival pose in `camera.world`. Add `camera.inspectionTarget` naming the object the viewer follows, and `camera.departure` with `pose` (pos/look/fov/roll) and `at`. An `at` anchor accepts a frame, phrase/occurrence/offsetFrames, or event/offsetFrames. The final beat uses `{"end":true}` to resolve total−1 after voice alignment.

~~~json
{
  "frame": 0, "purpose": "Follow the hand into the working mechanism",
  "narration": "One hand moves back and forth.",
  "camera": {
    "world": {"pos":[-2,2.6,5],"look":[0,1,0],"fov":43,"roll":0},
    "inspectionTarget": "handle and operator",
    "departure": {"at":{"event":"handReleases"},
      "pose":{"pos":[-1.5,2.4,4.6],"look":[0,1,0],"fov":43,"roll":0}}
  }
}
~~~

The compiler resolves `at` to departure.frame. Require arrival < departure < next arrival, and final departure = total−1. The first arrival includes worldStart/openingArrivalFrames when present. The camera carries its motion through successive poses in the same world or follow space. Travel to the next pose uses the interval between the current departure and next arrival. If the handoff reads as a cut, start it earlier or shorten the path. Use `inspectionPath:"orbit"` for an authored arc that keeps the subject in view. An identical pose requires a `holdReason` describing the visible action or comparison. Set `camera.cut:true` on the destination when the edit is intentional. To carry movement through the edit, put the previous departure on the frame before the cut.

Follow poses are local to followActor; orbitWithActor rotates that local space by actor yaw. Supply `actorsAt(frame)` when calling cameraFromPlan across different follow spaces so each endpoint is transformed at its own time. The production template and perspective animatic do this. Inspection evaluation is deterministic for out-of-order frame requests. Old packets without cameraMode keep exact prior playback.

Write the subject and verb early. Define a technical term by the action it changes. Remove a clause that only repeats the previous picture or advertises the next explanation; preserve qualifications that change the claim. Keep the same unit visible in a scale comparison and follow the same person or object through a historical consequence.

## Source plan handoff check

Enter the episode's authored events and beats in direction.json. Consult the [optional schema example](../assets/remotion-starter/direction.example.json) to check a field or structure. Keep descriptive set/acting notes in SCRIPT.md or explicitly marked custom implementation notes. A descriptive field alone does not add renderer behavior. Camera followActor and worldBoxes actor references require that actor to have a supported action.motion track. For a stationary figure, give its preview box a fixed world center and omit the actor reference; do not invent motion merely to attach a box.

Every source event and beat has exactly one `frame` or `phrase` anchor; an event-name reference is supported inside departure.at, not as a beat/event anchor. Phrase anchors quote words actually present in the intended narration, and repeated phrases specify occurrence. Resolve timing again after recording; estimated frame numbers stay provisional.

Use actions for contact or authored root motion. Name actor, target and purpose, and four existing events in strict order: start < contact < effect < end. For an actor already holding at frame zero, set `initialState:"holding"` and start = contact = 0, then effect < end. Other coincident landmarks need a different event plan. Camera changes, valve states, geometry comparisons and labels can live in events/beats and scene code; they need no dummy contact action. Omit optional turnFrames when no timed turn is needed; when present it is a positive integer. A scene can use an empty actions array when it has neither a cast track nor timed contact. Each stock `cast` member needs an authored root track so the scene can place and pose it.

~~~json
{
  "actor":"operator", "target":"lever", "purpose":"Operate the lever",
  "start":"reach", "contact":"grasp", "effect":"pressed", "end":"settled"
}
~~~

Before handing off the text plan, check these source constraints against the example. The final lock still requires actual 48 kHz narration and checked words. Its diagnostics identify the failed stage; the producer corrects routine source errors and relocks, preserving the previous packet.

A labeled bounding-box animatic serves internal review. For additional editorial context, see the [optional camera and story studies](research/shorts-direction-research-2026-11-19.md#earlier-camera-and-directing-studies).
