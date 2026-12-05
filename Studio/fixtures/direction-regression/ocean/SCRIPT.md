# Ocean teleport

You vanish from the sunshine and appear at the bottom of the ocean. The camera can race downward to show the distance, but you have already arrived. At almost eleven kilometers deep, the surroundings are dark and the water pressure is enormous. Here is what changes as the camera leaves the surface. More water sits above us, and its weight raises the pressure. Near sea level, we already live under atmospheric pressure. Go down another ten meters and the water adds roughly another atmosphere. Keep descending and the increase continues. At the deepest ocean floor, the pressure is more than a thousand times the surface value. Now look at the air spaces in our simplified diagram. Gas compresses when the pressure around it increases. That makes an unprotected person very different from an animal adapted to the deep sea. This fictional teleport does not give us a reliable survival stopwatch, so the animation shows the pressure problem instead of inventing a countdown. Change one thing. Put the same person inside a properly designed deep sea vehicle. The outside water still pushes on the hull. The structure carries that load while the cabin can maintain a breathable environment at a much lower pressure. The location has barely changed, but the boundary around the person has. Darkness tells us where we went. The pressure demonstration explains why the trip requires protection.

Sources

https://oceanexplorer.noaa.gov/ocean-fact/deep-habitat/
https://oceanexplorer.noaa.gov/ocean-fact/ocean-depth/


Production direction (22 November 2026)

| Beat | Visible event and camera purpose | Sound choice |
| --- | --- | --- |
| Opening | Person vanishes at frames 9–10; the camera pulls back to reveal both surface and destination by frame 32. | Short synthetic teleport cue; no splash, because nobody enters the water by falling. |
| Depth | The explanatory dive launches at frame 86 and arrives at frame 113, using the selected 22-frame main move. | One focal travel cue. |
| Load | The camera reveals the compressed water column; nine illustrative layers accumulate behind the subject. | Incidental motion omitted. |
| Pressure and gas | Reframe to a qualitative gas-volume diagram; the second gas sphere shrinks while the person's body is unchanged. | Voice leads; no literal sound for each arrow. |
| Adaptation | Show an illustrative fish beside the same unprotected character. | No decorative fish sound. |
| Uncertainty | Head reaction and pressure arrows support the explicit refusal to invent a survival stopwatch. | The same musical theme continues. |
| Protection | Reveal a pressure-hull cutaway around the person; reach and operate a shared-coordinate console control. | Supporting confirmation ding at the visible readout change. |
| Hull and payoff | Reframe to the entire boundary and inward load arrows, then compare exposed-before with protected-after. | Score resolves through the existing arrangement. |

All camera poses and 3D proxy boxes are in direction.json; the scene and perspective animatic share cameraFromPlan. The vertical world is compressed for explanation, explicitly labeled. Illumination is a cutaway convention; the image does not assert that sunlight reaches this depth. The gas-volume illustration is qualitative rather than a numerical physiological or ideal-gas simulation. The hull is a generic concept, not a drawing or claimed depth rating of Alvin or another existing vehicle. The console changes an indicator; it does not confer structural safety.

Verified claim mapping:
- NOAA deep-habitat page: increasing pressure, approximately one added atmosphere per 10 m, and absent sunlight in the deep ocean.
- NOAA ocean-depth page: Challenger Deep is approximately eleven kilometres deep; exact estimates differ.
- NOAA animal-pressure page: gas-filled spaces distinguish pressure effects among organisms. https://oceanexplorer.noaa.gov/ocean-fact/animal-pressure/
- WHOI personnel-sphere explanation: a pressure-resistant hull separates the much lower-pressure occupied cabin from the surrounding water. This supports the principle, not a full-ocean rating for Alvin. https://www.whoi.edu/oceanus/feature/building-the-next-generation-alvin-submersible/

The 60.72-second existing narration is unchanged. Word timing remains provisional ASR and the encoded mix requires listening before final approval.

## Current direction and sound plan

Consolidated on 22 November 2026 from the actual current direction packet and rendered fixture. This is a record of current decisions, not a claim that alternatives were rendered or audience-tested before the existing narration. Four packets remain provisional ASR; this table does not certify word/caption accuracy.

**Selected opening:** A person teleports immediately; the later camera journey explains depth rather than depicting a fall.
**Unrendered alternative:** Begin at the seafloor and reveal the surface above. This risks making the teleport premise less legible before its consequence.

The following are directing excerpts, not a replacement transcript. Camera poses come from timeline.ts for mechanism/history, and the authored world keys in the locked packet for ocean/unusual/scale. The linked audiovisual animatic uses those same camera samples and actual sound markers.

| Frames / seconds | Narration anchor | Visible cause, action or consequence | Camera / focal handoff | Actual sound and music decisions |
| --- | --- | --- | --- | --- |
| 0–112 / 0.00–3.77s | You vanish from the sunshine and appear at the bottom of the ocean. | Immediate teleport; staging: Surface, Person, Seafloor | brisk; look [0, -0.5, 0] / 22f main travel | travel P3 @ 86; teleport P3 @ 10; energy 0.25 @ opening (0) |
| 113–229 / 3.77–7.67s | The camera can race downward to show the distance, but you have already arrived. | Explain depth through travel; staging: Surface, Person, Seafloor | brisk; look [0, -9, 0] / 22f main travel | No new effect onset; prior tails may continue; Continue the shared theme / interpolate its event curve |
| 230–417 / 7.67–13.93s | At almost eleven kilometers deep, the surroundings are dark and the water pressure is enormous. | Establish dark destination; staging: Person | brisk; look [0, -9, 0] / 22f main travel | No new effect onset; prior tails may continue; Continue the shared theme / interpolate its event curve |
| 418–630 / 13.93–21.03s | More water sits above us, and its weight raises the pressure. | Reveal water above; staging: Surface, Person, Seafloor | brisk; look [0, -1, 0] / 22f main travel | No new effect onset; prior tails may continue; Continue the shared theme / interpolate its event curve |
| 631–858 / 21.03–28.63s | Go down another ten meters and the water adds roughly another atmosphere. | Show accumulating pressure; staging: Gas diagram, Person | brisk; look [1.2, -8.8, 0] / 22f main travel | No new effect onset; prior tails may continue; Continue the shared theme / interpolate its event curve |
| 859–992 / 28.63–33.10s | Now look at the air spaces in our simplified diagram. | Compress gas space; staging: Gas diagram, Person | brisk; look [3, -8.65, 0] / 22f main travel | No new effect onset; prior tails may continue; energy 0.65 @ air (859) |
| 993–1109 / 33.10–37.00s | That makes an unprotected person very different from an animal adapted to the deep sea. | Compare exposed states; staging: Person | brisk; look [-0.5, -9, 0] / 22f main travel | No new effect onset; prior tails may continue; Continue the shared theme / interpolate its event curve |
| 1110–1301 / 37.00–43.40s | This fictional teleport does not give us a reliable survival stopwatch, so the animation shows the pressure problem instead of inventing a countdown. | Qualify hypothetical result; staging: Person | brisk; look [0, -8.9, 0] / 22f main travel | No new effect onset; prior tails may continue; Continue the shared theme / interpolate its event curve |
| 1302–1414 / 43.40–47.17s | Change one thing. | Introduce protective boundary; staging: Cutaway hull, Person | brisk; look [0, -8.8, 0] / 22f main travel | cabin-confirmation P2 @ 1380; Continue the shared theme / interpolate its event curve |
| 1415–1640 / 47.17–54.70s | The outside water still pushes on the hull. | Show load carried by hull; staging: Cutaway hull, Person | brisk; look [0, -8.8, 0] / 22f main travel | No new effect onset; prior tails may continue; Continue the shared theme / interpolate its event curve |
| 1641–1821 / 54.70–60.73s | The location has barely changed, but the boundary around the person has. | Compare protected and exposed; staging: Cutaway hull, Person | brisk; look [-0.8, -8.8, 0] / 22f main travel | No new effect onset; prior tails may continue; energy 0.2 @ payoff (1641) |

### Acoustic selection record

These descriptions explain the actual current cue choices. They supplement the render packet without changing the locked voice or audio recipes. Gains and durations below are settings, not a claim of audibility on every device.

- **incidental — omit (P0):** Omit decorative motion and irrelevant environment sounds.
- **travel — descent at frame 86 (2.87s), P3:** Emphasize the explanatory camera journey. Broad soft air sweep supporting the camera launch/travel, tapering before the destination. Avoid: A literal environmental wind claim, exaggerated bass impact, or an accent after arrival. Source preference: current procedural recipe `whoosh`; duration 0.7s, peak setting -23 dBFS. Keep the approved preset where applicable; any recorded/hybrid replacement needs rights and contextual listening review.
- **teleport — teleportArrive at frame 10 (0.33s), P3:** Mark fictional teleport, without implying water entry. Brief soft synthetic transition, close graphic emphasis; quick attack, rounded tail. Avoid: Water-entry splash: the person changes location rather than falling through water. Source preference: current procedural recipe `whoosh`; duration 0.3s, peak setting -24 dBFS. Keep the approved preset where applicable; any recorded/hybrid replacement needs rights and contextual listening review.
- **cabin-confirmation — switchEffect at frame 1380 (46.00s), P2:** Confirm the visible control operation, not the pressure-hull safety rating. Short clean confirmation tone attached to the visible control result. Avoid: An alarm or sound implying that this fictional hull has a certified depth rating. Source preference: current procedural recipe `ding`; duration 0.25s, peak setting -26 dBFS. Keep the approved preset where applicable; any recorded/hybrid replacement needs rights and contextual listening review.

The score keeps one identity across the story. Its event curve changes arrangement energy; speech ducking and focal-effect ducking apply in the shared mixer. Complete encoded listening remains a separate gate.
