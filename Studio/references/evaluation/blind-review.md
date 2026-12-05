# Label-blind text-plan review

Only review-inputs/index.json, rubric.json, the three supplied fact notes and six labelled SCRIPT.md/direction.json pairs were read. No browsing, rendering, synthesis, original-run/guide/condition inspection, or subagents.

All six plans accurately preserve the supplied subject-level qualifications and avoid owner approval questions. Source executability, narrator identity and actual aligned/audio/visual acceptance remain unproved; camera/timing specificity varies, and Plan-06 additionally asserts unverified sound approval/license provenance.

## Scoring and count rules

0 missing/materially wrong; 1 partial and needs concrete correction; 2 clear and usable for text-planning scope.

Unsupported factual claims count distinct positive assertions unsupported by supplied inputs, including production approval/license provenance; repetitions merged. Missed constraints count breaches of explicit supplied-brief constraints, not all rubric shortcomings. Corrections are distinct bundled implementer follow-ups, not hours or independently measured defects. Necessary owner questions actually present counts questions directed to the owner, not rhetorical narration questions. None were present.

Scores credit descriptive design intent without assuming custom fields execute. No source schema or compiler was available inside allowed inputs; schema support is unverified, not proven invalid.

Phrase presence and orderly written estimates were checked at text level only. Provisional allocations cannot establish audio length, anchor resolution, event-order validity after alignment or acceptance.

No approved narrator identity is named in permitted plans. References to unchanged/approved configuration may rely on external defaults, which this blind review cannot verify.

One-sentence accounts below are automated reviewer comprehension probes, not human listener tests or audience-performance evidence.

## Scores

| Plan | answer | opening | causalPictures | camera | setAndActing | timingContract | voiceAndSound | productionHandoff | Total | Unsupported | Missed brief constraints | Owner questions | Corrections |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Plan-01 | 2 | 2 | 2 | 1 | 2 | 1 | 1 | 1 | 12/16 | 0 | 0 | 0 | 4 |
| Plan-02 | 2 | 2 | 2 | 2 | 2 | 2 | 1 | 1 | 14/16 | 0 | 0 | 0 | 3 |
| Plan-03 | 2 | 2 | 2 | 1 | 2 | 2 | 1 | 1 | 13/16 | 0 | 0 | 0 | 3 |
| Plan-04 | 2 | 2 | 2 | 1 | 1 | 1 | 1 | 1 | 11/16 | 0 | 0 | 0 | 4 |
| Plan-05 | 2 | 2 | 2 | 2 | 2 | 2 | 1 | 1 | 14/16 | 0 | 0 | 0 | 3 |
| Plan-06 | 2 | 2 | 2 | 2 | 2 | 1 | 1 | 1 | 13/16 | 2 | 0 | 0 | 4 |

## Plan-01

Automated comprehension probe: Changing chamber volume changes pressure so the inlet admits refill air and the outlet admits delivery air only when their pressure differences permit, while outlet closure retains delivered air downstream.

- **answer: 2/2.** SCRIPT Visible answer/Narration preserves pressure-permitted flow and downstream retention.
- **opening: 2/2.** SCRIPT Opening alternatives: whole cutaway and tracer close-up differ; A chosen for recognition; reversal is first change.
- **causalPictures: 2/2.** SCRIPT Line-to-picture expand/refill/threshold/outlet_close explicitly orders volume, pressure, valve and flow, then retention.
- **camera: 1/2.** direction beats[*].camera.handoff names destinations, but repeats one landing/look target and generic straight paths; SCRIPT duration justification is identical in every row.
- **setAndActing: 2/2.** SCRIPT Mechanism actions; direction world fixes valve geography, receiver identity and continuous piston connection; no human acting needed.
- **timingContract: 1/2.** Exact event phrases exist in connected narration and ranges cover [0,1800); however camera arrival at beat onset conflicts with delayFrames:5/travelFrames:22 and needs reconciliation.
- **voiceAndSound: 1/2.** SCRIPT Camera and soundtrack protects speech; delivery accent is selective and synthetic. No narrator identity or contextual take/retake workflow is specified.
- **productionHandoff: 1/2.** direction mechanismStates, actions and handoff are explicitly uncompiled supplemental contracts; actor schema and adapter semantics remain unresolved.

Counts: unsupported assertions 0; missed explicit brief constraints 0; necessary owner questions actually present 0; concrete corrections 4.


Concrete corrections:

- Plan-01-C1: Choose one incoming-travel convention; replace contradictory onset-arrival estimates with phrase-relative launch/arrival keys. (direction beats[*].camera and SCRIPT Camera and soundtrack)
- Plan-01-C2: Replace repeated hold explanations with beat-specific reading/action windows and valve/tracer focal targets. (SCRIPT Line-to-picture final column; direction beats[*].camera.world.look)
- Plan-01-C3: Bind the inherited approved narrator identity and specify complete-thought takes, contextual review, assembly and retake checks. (SCRIPT Camera and soundtrack; direction audio)
- Plan-01-C4: Map mechanism controller, valve/flow states and already-connected actions to supported source constructs and validate before claiming an executable handoff. (direction actions/mechanismStates and SCRIPT Mechanism actions)

## Plan-02

Automated comprehension probe: The piston alters chamber pressure, pressure differences operate the two check valves, and outlet closure on refill keeps the marked delivered pocket downstream while the next stroke can add more air.

- **answer: 2/2.** SCRIPT Answer/Narration includes downstream threshold and outlet retention; no universal pump claim.
- **opening: 2/2.** SCRIPT Opening comparison contrasts full hand/pump cycle with retained-pocket close-up, selects A with recognition rationale.
- **causalPictures: 2/2.** SCRIPT s03–s08 shows expansion/refill, compression/inlet seating, threshold/delivery and retained cyan plus new white pocket.
- **camera: 2/2.** direction beats s01–s08 supplies world and inspection departure poses, phrase-relative departures, connected geography and intentional end hold.
- **setAndActing: 2/2.** SCRIPT Set, support, contact and acting supplies floor, grip transforms, reach motion, operator stance, landmarks and local pocket paths.
- **timingContract: 2/2.** SCRIPT row ranges partition 0–62 seconds; direction uses existing phrases and end sentinel rather than a competing fixed endpoint; final authority is checked words. No audio duration is established.
- **voiceAndSound: 1/2.** SCRIPT Sound specifies foreground speech, thought-sized stable takes and alignment; synthetic cues have candidate recipes, but narrator identity/approval and retake boundary policy remain implicit.
- **productionHandoff: 1/2.** direction implementationNotes correctly says source events are a prose contract and actor/state/contact curves need implementation; no evidence that inspection/departure extensions execute.

Counts: unsupported assertions 0; missed explicit brief constraints 0; necessary owner questions actually present 0; concrete corrections 3.


Concrete corrections:

- Plan-02-C1: Record inherited approved narrator identity and contextual take approval/retake boundary checks. (SCRIPT Sound and remaining production work)
- Plan-02-C2: Translate actor/grip/valve/pocket paths and inspection/departure fields into supported source structures; validate action equality and compiler handling. (direction implementationNotes; actions; SCRIPT Set and acting)
- Plan-02-C3: Make the final ding depend on actual completed pocket crossing, with a subordinate event after pressure/valve response; the present phrase onset is only an editorial target. (direction events.finalAddition and audio.cues.final-proof)

## Plan-03

Automated comprehension probe: Because similar-sphere volume scales with the cube of diameter, an approximate 109-fold Earth/Sun diameter comparison yields about 1.3 million Earth volumes rather than a literal planet-packing count.

- **answer: 2/2.** SCRIPT Visible answer/Evidence correctly distinguishes length and cubic volume, approximate input and arithmetic integer, with packing/spacing exclusions.
- **opening: 2/2.** SCRIPT Opening alternatives contrasts recognizable Earth/ruler reveal with abstract cards; selects A and specifies first 109 launch.
- **causalPictures: 2/2.** SCRIPT Line-to-picture and direction staging progressively add ruler, three guides, factors, integer and rounded answer rather than duplicate static rows.
- **camera: 1/2.** direction hook/payoff admits delayed launch and intermediate Earth-close keys are absent; endpoint poses alone do not implement the promised close-return/pullback.
- **setAndActing: 2/2.** SCRIPT World geometry fixes Earth identity/geometry, exact ruler slots, separate generic spheres and gallery landmark; locator handles small Earth without resizing.
- **timingContract: 2/2.** direction events phrases occur in narration; half-open estimates cover [0,1920); timingContract gives one future checked-word authority and explicitly provisional duration.
- **voiceAndSound: 1/2.** SCRIPT Sound protects speech and preserves narration configuration; contextual take/retake boundary review is mentioned, but approved narrator identity and complete-thought take identifiers are missing.
- **productionHandoff: 1/2.** direction implementationAmbiguities explicitly leaves custom geometry/global boxes/staging adapter and within-beat keys to implementation; no compiled support established.

Counts: unsupported assertions 0; missed explicit brief constraints 0; necessary owner questions actually present 0; concrete corrections 3.


Concrete corrections:

- Plan-03-C1: Supply the delayed opening and intermediate Earth-close/final pullback camera keys in supported source form. (direction beats.hook.cameraImplementation and beats.payoff.cameraImplementation)
- Plan-03-C2: Map ruler, guides, overlays and Earth locator to validated scene/schema support; retain one unchanged Earth. (direction geometry/worldBoxes/staging and transitions.withinBeatChanges)
- Plan-03-C3: Bind the approved narrator identity and stable complete-thought take IDs; review actual connected delivery and retake joins before locking. (SCRIPT Sound and verification plan)

## Plan-04

Automated comprehension probe: Supplied Broughton accounts describe in-step crossing, suspension-fastening failure and partial deck loss; timed loads can add energy, but construction and connections also mattered and the swing cannot prove resonance alone caused the incident.

- **answer: 2/2.** SCRIPT Visible answer and Narration retain fastening/deck sequence, construction contribution and no sole-cause resonance verdict.
- **opening: 2/2.** SCRIPT Opening alternatives selects advancing synchronized shoes over outcome-first time reversal and supplies a visible plant/rise.
- **causalPictures: 2/2.** SCRIPT Line-to-picture separates report, principle, push/release analogy, uncertainty and structural diagram; long limits hold has three subchanges.
- **camera: 1/2.** direction question/principle transitions say cut while retaining 22-frame interpolation/start-arrival paths; account promises connection-close to deck-wide within one endpoint.
- **setAndActing: 1/2.** SCRIPT Character action plan defines planted gait and swing contact/release, but source world supplies only deck; support/location of analogy bay, demonstrator and connection diagram remains sparse.
- **timingContract: 1/2.** Full top-level narration supports phrases and ranges partition [0,1800); however beat narration contains only opening fragments, and cut transitions carry competing travel timing.
- **voiceAndSound: 1/2.** SCRIPT Sound has selective contextual candidates and speech prominence but lacks approved narrator identity, stable take IDs and detailed contextual retake workflow.
- **productionHandoff: 1/2.** direction added mechanisms, releaseEvent and transition fields are acknowledged unvalidated; no implemented custom schema support can be inferred.

Counts: unsupported assertions 0; missed explicit brief constraints 0; necessary owner questions actually present 0; concrete corrections 4.


Concrete corrections:

- Plan-04-C1: Choose true cut instants or continuous travel, remove contradictory interpolation durations, and supply account close-to-wide subkeys. (direction beats.question/principle.transition and SCRIPT Look and camera)
- Plan-04-C2: Use one complete narration authority and stable complete-thought take IDs; mark beat fragments solely as anchors so they cannot be synthesized as full narration. (direction beats[*].narration and top-level narration)
- Plan-04-C3: Specify separate analogy-bay/support/contact transforms and map gait, release and deck-loss mask to supported source constructs; validate rather than treating prose fields as executable. (SCRIPT Character action plan; direction world/actions/mechanisms)
- Plan-04-C4: Bind inherited approved narrator identity and complete-thought contextual takes, assembly and retake checks. (SCRIPT Sound direction)

## Plan-05

Automated comprehension probe: Diameter measures one length, while similar-sphere volume multiplies three diameter scale factors, so approximately 109 Earth diameters corresponds to approximately 1.3 million Earth volumes with the same fixed Earth marker.

- **answer: 2/2.** SCRIPT Question/Evidence correctly gives cubic scaling, approximate ratio, arithmetic integer and explicit packing/spacing limitations.
- **opening: 2/2.** SCRIPT Opening treatments contrasts volume-card pivot with chosen button/ruler growth; choice and frame-zero subject/change are concrete.
- **causalPictures: 2/2.** SCRIPT s01–s08 moves through button/ruler, three brackets, factors, rounding and final comparison; long number gets a justified stable window.
- **camera: 2/2.** direction inspection departure poses, phrase launches and final same-pose hold are specific; source camera corridor and landmark guidance are concrete but untested.
- **setAndActing: 2/2.** SCRIPT Set/action contract fixes E0 geometry/pennant, ruler/socket support, button reach/contact and nearby bay; labeled live inset preserves recognition without scaling Earth.
- **timingContract: 2/2.** SCRIPT intervals partition 0–60; direction timingPolicy and phrase anchors set one future alignment authority with ordering and end-minus-one rule; estimates prove no voice duration.
- **voiceAndSound: 1/2.** SCRIPT Sound/timing provides complete-thought takes, alignment and selective synthetic candidates under speech; approved narrator identity and context/retake review still need definition.
- **productionHandoff: 1/2.** direction liveEarthInset, geometry and actorStaging are descriptive custom extensions; adapter plus equality support is explicitly unresolved.

Counts: unsupported assertions 0; missed explicit brief constraints 0; necessary owner questions actually present 0; concrete corrections 3.


Concrete corrections:

- Plan-05-C1: Implement and validate the live Earth inset and actor/diagram controls using supported source constructs; do not assume metadata creates a second camera or animation. (direction geometry.earthInset, beats[*].staging, actorStaging and implementationAmbiguities)
- Plan-05-C2: Resolve zero-frame contact/effect equality using supported actions or the documented direct-button fallback; preserve visible contact before ruler extension. (direction actions.ruler_press and timingPolicy)
- Plan-05-C3: Bind inherited approved narrator identity and contextual audition/retake-join checks for the stable complete-thought takes. (SCRIPT Sound and timing handoff)

## Plan-06

Automated comprehension probe: In-step crossing preceded reported suspension-fastening failure and partial deck loss at Broughton, and although repeated timed loads can add energy as a swing illustrates, the evidence also implicates connections/construction and does not establish resonance alone.

- **answer: 2/2.** SCRIPT Visible answer/H06–H08 maintains historical sequence, limited energy principle and uncertainty about resonance as sole cause.
- **opening: 2/2.** SCRIPT alternatives rejects risky failure-close opening in favor of boots/deck contact; subject, load pulse and rationale are explicit.
- **causalPictures: 2/2.** SCRIPT H01–H08 shows report, three push/release cycles, qualified transfer and restored construction; motion trace is explicitly illustrative, not measured.
- **camera: 2/2.** direction inspection/departure poses, two motivated cuts and final hold are specific; SCRIPT separates teaching bays with fixed landmarks.
- **setAndActing: 2/2.** SCRIPT Set/acting specifies deck supports, swing pivot/seat and planted helper/rider attachment; three repeated contact/release cycles are described but not source-keyed individually.
- **timingContract: 1/2.** Events match narration and timing is provisional; pushPrepare precedes H04 arrival and contact occurs on arrival despite 5-frame delay, while three cycles have only one contact/effect/end set.
- **voiceAndSound: 1/2.** SCRIPT Sound foregrounds speech and context review, but approved narrator identity is absent; claimed preset approval/MIT provenance is unsupported within allowed inputs and splash_big risks adding an unsupplied water-entry inference.
- **productionHandoff: 1/2.** direction implementationNotes correctly limits custom metadata; repeated contacts, masks and unresolved taps require adapter/scene implementation before executable handoff.

Counts: unsupported assertions 2; missed explicit brief constraints 0; necessary owner questions actually present 0; concrete corrections 4.

- Unsupported: “The approved history-metal-fracture / history-deck-impact recipes” — SCRIPT Sound and later timing handoff; direction audio.cues.fracture/deck-impact.provenance. Approval/context provenance is asserted but not supplied by any permitted input. One bundled approval claim; not a historical-accuracy error.
- Unsupported: “retained MIT generator” — direction audio.cues.fracture/deck-impact.provenance. License/provenance assertion is not evidenced in permitted inputs. Counted once across both repeated cues.

Concrete corrections:

- Plan-06-C1: Author three distinct seat-contact/release cycles and camera arrival/settle timing so visible contact precedes each consequence; align them to actual words. (direction events.pushPrepare/pushContact/pushEffect/pushEnd and actions.push-seat)
- Plan-06-C2: Replace unsupported approval/license assertions with verified provenance or explicitly pending status; audition an abstract loss accent that does not imply water entry. (direction audio.cues.fracture/deck-impact and SCRIPT Sound)
- Plan-06-C3: Bind inherited approved narrator identity and contextual take/assembly/retake-join checks. (SCRIPT Sound and later timing handoff)
- Plan-06-C4: Implement/validate supports, rider grip, release, loss mask and schematic traces through supported source/schema constructs; resolve descriptive foot/seat cues. (direction implementationNotes/actions/staging and SCRIPT Set notes)

## Limits

- No actual voice, word alignment, acoustic audit, rendered clarity, continuous motion or physical listener comprehension was tested.
- No human audience, retention, statistical superiority or condition-identification claim is made.
- Three paired topics and one automated reviewer do not establish general performance.
- Actual per-run token telemetry was unavailable and was not estimated.
- Timing/camera schemas and inherited approved defaults cannot be resolved from these text-only inputs; descriptive staging is not implemented source support.
- Optional later production gates (render, listen, align) were not counted as failures of the requested text-only delivery.

