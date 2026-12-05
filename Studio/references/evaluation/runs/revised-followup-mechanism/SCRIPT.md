# Why does the air go one way?

Text-only source treatment: 1080×1920, 30 fps, estimated 60 seconds / 1,800 frames. Every frame and thought duration is provisional until actual voice alignment. This is source direction.json, not a locked timing packet. Stable narration segment IDs S01–S09 each contain one complete thought.

## Visible answer and factual scope

Viewer question: Why can a hand moving back and forth deliver air one way?

Answer: In this illustrative piston chamber, expanding volume lowers pressure enough to permit inlet flow under a favorable pressure difference. Compression closes the inlet and opens the outlet once chamber pressure exceeds downstream pressure. Outlet closure during refill keeps delivered air downstream. Hand movement drives the piston; pressure differences govern valve response.

All consequential physical claims in this script use only the [supplied evidence notes](../../mechanism-prompt.md). Retain the primary construction attribution, [Nitto Kohki linear piston operating principle](https://www.nitto-kohki.eu/en/operating-principles-en/linear-piston-pumps.html), beside the pressure/valve claims below. Its electromagnetic drive differs from this hand schematic. The URL was supplied, not browsed or freshly verified. The physiology paper's unavailable full text is not sole evidence for valves and is not used here.

Ending image: the same amber group stays beyond the closed outlet on refill, then a second group joins it after the following compression. This visible consequence resolves the opening question.

## Opening comparison

A — wide contradiction, selected. Frame-zero subject: the fisherman's dot hand already gripping the pump handle, with downstream tube and amber group readable simultaneously. First spoken verb: “moves.” First visible change: handle reverses while air already delivered remains downstream; a demonstration delivery crosses at provisional frame 30. Reset visibly to an illustrative explanatory cycle at frame 150.

B — outlet-first consequence. Frame-zero subject: amber group just beyond the outlet. First spoken verb: “stays,” in the alternative line “This air stays out, even when the handle comes back.” First visible change: flap seats while amber group stays beyond it. Pull wide to reveal reversing handle.

Select A because a proposed phone framing can compare input and output before introducing terminology. This is a text-based scratch comparison only: no audible scratch read, phone preview or viewer experiment was performed. Give hand, handle and air marker enough screen area to compare without reading labels.

## Connected narration and line-to-picture plan

Read the spoken thoughts in order as a continuous script. Claim source E below means the supplied evidence notes and the retained Nitto Kohki attribution above; illustrative staging details are director choices. Factual scope is this chamber, never every bicycle pump.

| Thought / provisional range | Spoken thought and source | Before → action → after / answer | Word/event; useful sound | Focal handoff; camera arrival and departure | Why this interval earns attention |
| --- | --- | --- | --- | --- | --- |
| S01 [0,150) / 0–5s | “One hand moves back and forth. So why does the air keep going one way?” Source E. | Handle reverses after a delivery; the same amber marker stays downstream. | “moves” / firstDelivery=30. Narration P3; incidental sounds omitted P0. | handle and outlet; arrival 0, departure 128. | Compare reversing input with persistent output. |
| S02 [150,330) / 5–11s | “Here is an illustrative chamber with two check valves: one inlet, one outlet.” Source E. | Label the inlet at left and outlet at right; reset to an illustrative cycle. | “two check valves” / scope=150. Narration P3; incidental sounds omitted P0. | two valves; arrival 150, departure 308. | Distinguish the two working paths. |
| S03 [330,540) / 11–18s | “Pull up. The piston makes more room inside the chamber, lowering its pressure.” Source E. | Hand lifts the piston; chamber volume grows and its comparative pressure indicator falls. | “Pull up” / pullStart=330. Narration P3; incidental sounds omitted P0. | piston and chamber; arrival 330, departure 518. | Follow volume change into pressure change. |
| S04 [540,750) / 18–25s | “When the pressure difference permits, air enters through the inlet. The outlet stays closed.” Source E. | Inlet opens under the favorable pressure difference; markers enter while outlet stays seated. | “air enters” / refill=540. Narration P3; incidental sounds omitted P0. | inlet and closed outlet; arrival 540, departure 728. | Inspect opposite valve states and inlet flow. |
| S05 [750,960) / 25–32s | “Push down. The chamber gets smaller. Compression closes the inlet, keeping that route shut.” Source E. | Hand lowers piston; inlet seats as compression begins. Outlet initially remains seated. | “Push down” / pushStart=750. Narration P3; incidental sounds omitted P0. | piston and inlet seat; arrival 750, departure 938. | See compression and inlet seating separately. |
| S06 [960,1170) / 32–39s | “The outlet opens once chamber pressure exceeds the pressure downstream. Now air leaves the chamber.” Source E. | Comparative chamber indicator exceeds downstream indicator; outlet opens and amber group crosses. | “once chamber pressure exceeds” / outletOpens=960. Narration P3; synthetic crossing accent P2 at markerCrosses=1020. | outlet and crossing marker; arrival 960, departure 1148. | Read the pressure threshold, then follow its consequence. |
| S07 [1170,1380) / 39–46s | “Pull again. The outlet closes, and the air already delivered stays downstream while the chamber refills.” Source E. | Reverse handle; outlet seats. Amber group remains beyond it as new air enters the inlet. | “Pull again” / pullAgain=1170. Narration P3; incidental sounds omitted P0. | outlet and delivered marker; arrival 1170, departure 1358. | Track the same group to prove delivery is not undone. |
| S08 [1380,1560) / 46–52s | “The handle moves the piston. Pressure differences decide when the valves open and close.” Source E. | Return wide; follow handle linkage to piston, then comparative pressure indicators to valve states. | “Pressure differences” / pressureSummary=1380. Narration P3; incidental sounds omitted P0. | handle, piston and both valves; arrival 1380, departure 1538. | Reconnect operator and pressure-controlled mechanism. |
| S09 [1560,1800) / 52–60s | “Watch the next stroke: back and forth at the handle, another delivery through the outlet.” Source E. | Repeat compression; a second marked group joins the first downstream, demonstrating the answer. | “next stroke” / nextStroke=1560. Narration P3; incidental sounds omitted P0. | handle and two delivered groups; arrival 1560, departure total−1 after alignment. | Predict and observe the next delivery. |

## Set and acting — custom implementation notes

These notes require scene implementation; descriptive prose does not create renderer behavior. Use painted, ink-outlined 3D workshop scenery, bright neutral A lighting and the selected fisherman appearance: tapered shoulders, fuller lower torso and rounded base, preserved face/clothing, attached cap, thin continuously curved stroke limbs, dot hands and short shoes. No rigid elbow corners or new accessories. Use a quiet cool wall behind the valves and high window/rear shelf as wider-room landmarks.

World units: metres; floor y=0. Set extents x=−2.5…2.5, y=0…3, z=−1…2. Operator root near (−0.85,0,0.05), both feet planted. Cylinder centre (0,0.95,0), size (0.65,0.9,0.5), supported by a pedestal from floor to y=0.5. Inlet (−0.42,0.65,0), outlet (0.42,0.65,0), downstream tube extends right to x=1.4. Grip at x=0,z=0 travels vertically y=1.25…1.7. Adjust operator placement to actual rig reach before production. Feet, pedestal and pump share floor support. Hand and handle share a grip transform; rod remains attached to piston. Keep actor contact plane stable rather than letting billboarding slide the grip.

| Actor / intention / target | Starting pose / anticipation | Contact | Consequence | End and next pose |
| --- | --- | --- | --- | --- |
| operator / demonstrate pumping / handle | Already holding at frame 0; planted feet and bent curved arms, no invented reach | start=contact=0, initialState holding | Opening delivery frame 30; lift starts 330, compression 750, reversal/refill 1170, next compression 1560 | settled frame 1770; retain grip through the final comparison |

Only genuine hand contact is encoded as an action. Source events drive scene-specific piston, valve, pressure-indicator and marker animation; these are not dummy contact actions. Lift on pullStart; let pressure fall and inlet flow appear only when permitted at refill. Seat inlet at inletSeated during compression. Keep outlet shut until outletOpens, when the chamber indicator exceeds the downstream indicator. Follow the same amber group through markerCrosses. On pullAgain, outletSeated precedes refillAgain; the amber group stays downstream. At secondDelivery add a distinct second group. Author smooth mechanical stroke curves between these landmarks; no quantitative valve threshold or rated pressure is supplied.

All camera arrival/departure poses and low-cost worldBoxes live in direction.json. Remain in the open front corridor, z≥2.6, x=−2…1.3, keeping inlet left and outlet right. Arrival-to-departure travel is slower inspection; departure-to-next-arrival is the selected 22-frame main handoff. The opening is already at its readable pose at frame zero. No hard cuts. The first demonstration-to-explanation reset is explicitly labelled “illustrative cycle,” so it does not imply continuous piston state. Return to the same workshop landmarks and marked group for the closing comparison. Sweep lens, sightline and near-plane corners through the actual set during future production, including cap, grip, feet and moving piston checks. No geometry or moving preview was tested here.

## Illustration and audio direction

Persist “Illustrative cutaway.” At first close-up add “Valves enlarged • air markers illustrative • motion slowed.” Marker size, spacing and slowed motion explain the mechanism; they are not literal particles, particle counts, true distances or an assertion that a marked group cannot mix. Label arrows inlet/outlet only when framing has settled. Use comparative pressure indicators without numbers. Avoid universal pump layouts and any line connecting handle movement directly to flap commands.

Prioritize narration. Omit handle friction, valve clicks and camera whooshes (P0). One supporting P2 synthetic ding at markerCrosses marks the explained delivery: mid-register, soft short envelope, centred perspective, quiet provisional peak −24 dBFS, no metallic impact or alarm identity. The local recipe in direction.json is an ungenerated, unreviewed candidate; it claims no realistic recorded sound or listening approval. The existing approved fracture/impact recipe is unrelated to this pump and is not reused. No score (music array empty); speech and deliberate visual inspection carry the explanation and final delivery. Future sound review must check actual intelligibility and cue onset after relock.

## Handoff limits

No narration synthesis, audible scratch read, images, video, source compiler lock, mix, rendered acceptance or actual phone playback occurred. Timings are estimates, not aligned word onsets. Next production work would audition the complete thoughts, assemble 48 kHz speech, align and check words, correct event/beat frames, run the timing lock, then review moving contact, valves, camera and the endpoint. This evaluation stops with the text artifacts.
