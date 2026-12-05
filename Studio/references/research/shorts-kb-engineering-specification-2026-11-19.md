> Supplied research specification, preserved as historical source material. This is not an active instruction file. Later user choices and the current production guides govern implementation. Its initial status and proposed actions describe the time it was written; the current requirement audit records implementation and unresolved checks.

# Research and Engineering Specification
## YouTube Shorts Knowledge Base: Directing, Camera, Sound Effects, Music, and Reference-System Preservation

**Research date:** November 19, 2026  
**Reference implementation:** [mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts)  
**Reference revision inspected:** `e3b817b6afc6cd413466d43f11ba31209e034bbf`  
**Target:** The user's existing, customized YouTube Shorts knowledge base  
**Status:** Design and research. Implementation has not started.

---

# Part I — Project Objectives and Non-Negotiable Requirements

## 1. Project objective

The knowledge base must enable ChatGPT to independently produce engaging, professionally directed YouTube Shorts using a general topic description as its principal input.

The user should not have to specify every camera movement, scene, cut, transition, animation, or sound effect.

For example, the user may request:

"Create a video about what would happen if someone teleported to the bottom of the ocean."

The AI must determine the narrative, sequence of events, visual demonstrations, camera paths, character actions, sound effects, musical development, and pacing.

The system must produce a coordinated audiovisual experience rather than a series of illustrations that merely accompany narration.

## 1.1 Mandatory production requirements

| Property | Required behavior |
|---|---|
| Duration | 50–70 seconds |
| Narration | Continuous, fast-paced, clear, and free of unnecessary dramatic pauses |
| Explanation | Prefer concise, accessible language without sacrificing necessary accuracy |
| Visual identity | Consistent across all video topics |
| Subject matter | Broad and unrestricted by the original tutorial's historical-story format |
| Camera | Smooth, cinematic, purposeful; capable of slow, moderate, and rapid movement |
| Cuts | Controlled and motivated by the narrative |
| Sound effects | Selective, context-sensitive, and appropriately audible |
| Music | Coherent, supportive, and capable of changing intensity with the story |
| Captions and labels | Permitted by the user's customized instructions |
| Test video | Existing low-cost bounding-box/animatic workflow retained and improved where necessary |
| Validation | Double verification before and after every permitted modification |

Fast-paced storytelling does not mean that every shot must be short, every camera movement must be rapid, or every visible action must produce a sound.

The goal is continuous, meaningful progression.

## 1.2 Scope protection

The active improvement project must focus on:

- Narrative direction and its relationship to shot planning.
- Camera decision-making, movement intensity, and transitions.
- Visual pacing and meaningful visual changes.
- Narration-to-shot synchronization.
- Sound-effect selection, sourcing, timing, prioritization, and mixing.
- Background music selection, composition, adaptation, and mixing.
- Quality-control checks required to validate those behaviors.

The project must not independently redesign or replace existing character models, character aesthetics, environment aesthetics, materials, textures, lighting style, rendering style, visual effects appearance, output specifications, or unrelated systems.

A component may be inspected without being authorized for modification.

If a problem originates in a protected system, document it, identify a compatible workaround, and request separate authorization before changing that system.

## 1.3 Complete reference preservation versus restricted modification

Two requirements must be satisfied simultaneously:

1. Check that all useful features from the original GitHub reference are represented in the current knowledge base.
2. Do not overwrite or modify unrelated customized systems.

These requirements do not justify copying the original repository wholesale.

The correct target is **verified functional coverage**, not identical file names or identical implementations.

For every reference feature, determine whether the customized knowledge base already provides equivalent functionality. If it does, preserve it unless there is a verified problem.

If functionality is missing, determine whether restoring it falls inside the permitted improvement scope.

- **Inside scope:** Integrate the missing capability using the current architecture.
- **Outside scope:** Record the missing capability, its purpose, its dependencies, and a proposed compatible restoration. Do not modify protected systems without authorization.
- **Already implemented differently:** Accept functional equivalence when it meets the requirement.
- **Conflicting with newer customization:** Preserve the newer user requirement and adapt the reference feature if possible.
- **Obsolete, example-specific, or legally restricted:** Document the item rather than copying it blindly.

The complete reference audit is mandatory even when many features ultimately need no changes.

---

# Part II — Verified Original GitHub Repository

## 2. Reference implementation

The original repository is a Claude skill for creating animated Shorts using Three.js, Remotion, Python audio synthesis, and a reference-driven visual workflow.

Its README describes a 55–70-second animated-video process.

The example is a 67-second video about the Broughton suspension bridge collapse. The production system includes cartoon characters in a 3D environment, camera animation, narration timing, synthesized sound effects, music, rendering, and quality checks.

The repository also includes detailed style-analysis reports and reference images.

**Important distinction:** The reference repository is a working example and a collection of production techniques. It is not a fully general-purpose video-directing system.

Many instructions and functions are specifically written for the bridge video.

See [README.md](https://github.com/mromidev/claude-animated-shorts/blob/main/README.md) and [SKILL.md](https://github.com/mromidev/claude-animated-shorts/blob/main/SKILL.md).

## 2.1 Verified repository inventory

The inspected repository contains 98 files.

| Area | Number of files | Purpose |
|---|---:|---|
| Root files | 3 | Main instructions, README, license |
| Reference style guide | 1 | Reference style and narrative conventions |
| Reference reports | 8 | Analysis and measured visual properties |
| Reference frames | 38 | Sample frames from reference videos |
| Reference contact sheets | 20 | Frame collections from 20 analyzed Shorts |
| Example templates | 2 | Script and sandbox-entry examples |
| Audio source files | 8 | Sound synthesis, composition, DSP, timeline, and mixing |
| Bridge production files | 13 | 3D world, characters, camera, effects, and rendering |
| Production utilities | 5 | Frame extraction, comparison, merging, shot metadata, and QA |

The repository contains reference images, but its source tree does not contain a conventional library of downloadable prerecorded WAV sound effects.

Its sample audio pipeline generates effects and music from code.

## 2.2 Root files and foundational instructions

| File | Function | Audit requirement |
|---|---|---|
| `README.md` | Installation, architecture, pipeline, and example | Check whether equivalent setup and workflow documentation exists |
| `SKILL.md` | Main production instructions, constraints, workflow, and verification rules | Compare every instruction against the customized rules |
| `LICENSE` | MIT software-license terms | Preserve applicable notices when copying software or documentation |

The main skill includes the topic-to-script-to-voice-to-shot-plan workflow, camera instructions, audio generation, rendering, look matching, and final QA.

However, it also contains settings that conflict with the user's later requirements.

Examples include prohibiting captions, favoring small push-ins, a fixed sound-effect reduction, and a particular story formula.

These settings must not automatically overwrite the customized knowledge base.

## 2.3 Reference research files

The reference includes:

- `references/STYLE_BIBLE.md`
- `references/reports/CONTEXT.md`
- `references/reports/characters.md`
- `references/reports/depth.md`
- `references/reports/grade.md`
- `references/reports/lighting.md`
- `references/reports/motion.md`
- `references/reports/outlines.md`
- `references/reports/textures.md`

These files describe the observations, visual measurements, implementation experiments, and visual criteria used to reproduce the reference style.

Their reusable value includes measurable comparison techniques, visual-consistency checks, camera-motion analysis, framing analysis, character readability, and systematic quality improvement.

The original style values must not be treated as more authoritative than the user's existing customized style.

The 38 reference frames and 20 contact sheets are reference material. The repository explicitly identifies the frames as material for style study. They should not be treated as unrestricted production assets.

## 2.4 Camera and story system

Relevant files:

- `templates/bridge/story.ts`
- `references/reports/motion.md`
- `templates/bridge/world.ts`
- `templates/audio/timeline.py`

The reference implementation contains:

- Frame-based shot definitions.
- Camera keyframes.
- Camera position and look-at targets.
- Field-of-view changes.
- Camera roll.
- Smooth interpolation.
- Crossfades and flashes.
- Hard-cut decisions.
- Impact camera shakes.
- Shot-relative story time.
- Camera motion connected to animation timing.

The original system therefore already has substantial camera functionality.

It should not be classified as missing merely because the customized main instruction file does not explicitly mention it.

However, the existing camera implementation is optimized for the example video's measured motion style.

Its rules include small continuing push-ins and limited peak screen-space motion for certain transitions.

Those rules do not necessarily provide enough variation for rapid travel, dramatic scale changes, and other topics.

**Proposed improvement:** Keep the existing camera machinery where effective. Improve the logic that decides which movement to use, the intended intensity, and whether the resulting motion communicates meaningful visual information.

Do not replace the camera renderer merely to introduce a new directing policy.

## 2.5 Rendering and visual systems

The original bridge implementation includes:

| File | Primary responsibility |
|---|---|
| `Bridge.tsx` | Remotion composition and visual post-processing chain |
| `build.ts` | Environment geometry, props, material batching, and camera obstruction handling |
| `cardshade.ts` | Lighting of character cards |
| `cast.ts` | Character placement, animation, expressions, and effects |
| `grade.ts` | Color grading |
| `ink.ts` | Ink outlines and edge rendering |
| `lensblur.ts` | Depth-of-field processing |
| `lights.ts` | Lighting presets |
| `paint.ts` | Procedural painted textures |
| `shade.ts` | Shading implementation |
| `story.ts` | Story events, shots, and camera |
| `toon.ts` | Character drawing and effects |
| `world.ts` | Scene construction and frame-by-frame world updates |

All thirteen files must be represented in the reference audit.

However, their individual functions may already be implemented differently in the customized knowledge base.

These components are primarily protected under the current modification scope.

The camera and shot logic in `story.ts`, and any necessary interfaces, may be modified when verified as relevant and safe.

Other rendering components must be inspected for dependency and compatibility purposes, not automatically replaced.

## 2.6 Audio systems

The original repository includes eight audio files:

| File | Verified responsibility |
|---|---|
| `dsp.py` | Digital signal processing, filters, noise, envelopes, stereo placement, reverb, loudness measurement, WAV operations |
| `instruments.py` | Procedural synthesis of musical instruments |
| `mix.py` | Voice/music/SFX mixing, gain control, ducking, limiting, stems, reporting |
| `music.py` | Example-specific musical composition and arrangement |
| `sfx.py` | Sound-effect events, priorities expressed as gains, timing, placement, and rendering |
| `sfx_gen.py` | Procedural sound generators |
| `timeline.py` | Synchronization of sound events with picture, story time, and voice timing |
| `cues.md` | Example cue map and measured audio report |

The original `sfx_gen.py` contains generators for effects such as boots, creaks, chains, metal snaps, whooshes, splashes, bubbles, crowds, birds, wind, and other events.

This is considerably more extensive than a simple ding-and-beep generator.

However, procedural capability does not guarantee natural realism. The quality of each generator must be established through listening tests.

The original `music.py` contains a composition designed specifically for the bridge story. It is not, by itself, proof of a general music-composition system that can select appropriate music for every subject.

The original `mix.py` includes a speech-based music ducking mechanism and loudness analysis.

**Audit conclusion:** The existing audio system provides important mechanisms worth preserving. The main proposed changes concern sound-source selection, narrative priority, acoustic realism, adaptive composition, and final-mix validation.

## 2.7 Production utilities

The original utility scripts are:

| File | Purpose |
|---|---|
| `bridge-stills.mjs` | Render selected frames for visual inspection |
| `bridge_merge.py` | Merge separately developed components using file ownership and backups |
| `bridge_shots.py` | Export shot metadata for quality-control tools |
| `sbs_sheet.py` | Create side-by-side image comparisons |
| `short_qa.py` | Detect black/white frames, freezes, visual pops, and other measurable problems |

These are potentially useful beyond camera and sound.

The current knowledge base must be checked for equivalent capabilities.

The original `short_qa.py` is especially important. It demonstrates automated frame-level QA, but its current checks do not establish whether a visually moving scene is narratively interesting.

If an equivalent QA system already exists, enhance only the necessary directing checks.

If it is missing, determine whether the original tool can be integrated without changes to protected rendering systems.

## 2.8 Example and sandbox templates

The repository also contains:

- `templates/SCRIPT_example.md`
- `templates/sandbox_index_example.tsx`

The script example provides useful structure for facts, narration, and production timing.

The sandbox example supports isolated testing.

Both should be inspected for functional equivalents before any import.

## 2.9 Reference completeness requirement

The implementation audit must create a machine-readable inventory of every original repository file, including its path, content hash, functional purpose, dependencies, license considerations, and current disposition.

Each original file must receive one of the following outcomes:

**Equivalent present, original present, missing and in scope, missing but protected, superseded, example-specific, or not appropriate to import.**

No reference file may be silently skipped.

However, complete inventory coverage must not be confused with permission to copy every reference file into the active system.

The target is a verified, compatible knowledge base, not an unreviewed duplicate repository.

---

# Part III — Confirmed Problems and Unverified Causes

## 3. Problems observed in generated videos

The user has reported the following issues.

### 3.1 Weak visual progression

The ocean example begins with the character on a boat for approximately five seconds.

During that interval, the camera has little meaningful movement and the viewer remains focused on substantially the same visual information.

The story then cuts to the bottom of the ocean.

The problem is not necessarily the camera's physical speed.

The problem is that much of the explanation is delivered before the visual demonstration begins.

### 3.2 Camera movement lacks dramatic variation

Small push-ins can be too subtle to register as meaningful movement.

The existing approach appears to favor gentle movements even when the narrative benefits from fast travel, acceleration, strong perspective changes, or large-scale reveals.

### 3.3 The relationship between narration and visual events is sometimes weak

The narration may explain an event that could be shown directly.

This can create long periods in which the viewer hears new information but sees little new information.

### 3.4 Unnecessary narration detail

Some scripts use more words than the visual explanation requires.

The objective is not to remove scientific accuracy or necessary context.

The objective is to reduce redundant language and use the animation to communicate information.

### 3.5 Sound effects are insufficiently audible

Important sounds sometimes appear weak in the final mix.

Possible causes include inadequate gain, poor acoustic synthesis, frequency masking, music competition, weak transient design, incorrect timing, or rendering/mixing errors.

The cause cannot be confirmed without listening to the user's actual output and inspecting the modified audio system.

### 3.6 Sound selection lacks clear prioritization

An important water-entry event should normally receive stronger sound emphasis than an incidental boat creak.

The system must distinguish focal sounds, supporting sounds, subtle ambience, and unnecessary sounds.

### 3.7 Current implementation is not fully known

The user has modified the knowledge base since adopting the original GitHub repository.

The latest version might already include advanced pacing, captions, camera logic, sound generators, music rules, or quality-control checks.

Consequently, no proposed capability may be assumed absent until it is checked in the latest files.

---

# Part IV — Directing Architecture

## 4. Recommended logical components

The improved workflow needs the following functions:

1. Narrative interpretation.
2. Visual-event planning.
3. Camera direction.
4. Cut and transition selection.
5. Narration and visual synchronization.
6. Sound-effect direction.
7. Music direction.
8. Visual and audio verification.

These functions do not necessarily require eight agents, eight new folders, or eight new source files.

They can be implemented as extensions of the current system.

The audit must identify where each function already exists.

## 4.1 Topic interpretation

When the AI receives a general topic, it should identify:

- The central question or promise.
- The most important facts.
- The strongest visual demonstration opportunities.
- The likely narrative progression.
- The important consequences.
- Opportunities for surprise or a meaningful reveal.
- Information requiring captions, labels, indicators, or diagrams.
- Production constraints and factual uncertainty.

This produces a story concept, not a finalized narration.

For a video about the bottom of the ocean, the important visual concepts might include depth, darkness, pressure, scale, and the arrival at an extreme environment.

The AI should then decide which concepts should be demonstrated visually and which require spoken explanation.

## 4.2 Visual-event planning

A visual event is a meaningful change in what the viewer observes or understands.

Examples include:

- A character vanishing.
- A camera revealing a much larger environment.
- An object breaking.
- A mechanism opening.
- A previously hidden cause becoming visible.
- A measurement increasing.
- A character reacting.
- A danger becoming apparent.
- Two objects being compared.
- An object transforming.

A camera moving through unchanged scenery is not automatically a meaningful visual event.

The director must assign each event a purpose.

A proposed event should answer:

"What new information, action, consequence, or expectation does the viewer receive?"

If the answer is unclear, the event should be revised or removed.

## 4.3 Joint narration and visual planning

The system should not always fully finalize the narration before deciding what appears on screen.

Instead, it should create a coordinated narrative and visual plan.

For every major spoken statement, identify the corresponding visual event or demonstration.

The narration should add information that the picture does not already communicate clearly.

After narration audio is generated, use actual word timings to refine the shot boundaries, camera events, overlays, and sound cues.

This retains the original repository's useful word-alignment mechanism while improving the directing process.

## 4.4 Retention-oriented pacing

Fast pacing should be defined as sustained informational and emotional progression.

It should not be defined solely by cut frequency or camera velocity.

The director must manage several types of progression:

| Progression type | Example |
|---|---|
| Information | A depth counter reveals increasing distance |
| Action | The camera plunges beneath the ocean surface |
| Scale | The camera pulls away from a tiny character |
| Cause and effect | A mechanism activates and produces a visible result |
| Emotional | The character reacts to a discovery |
| Anticipation | An important object begins to emerge |
| Perspective | The camera reveals what is behind an object |

The video should avoid extended intervals in which none of these progress meaningfully, unless there is a documented narrative reason.

A review threshold near two seconds can be used to flag stagnant intervals, but it must not be a hard cut requirement.

## 4.5 Research basis and limitations

A 2026 study, *The Dynamic Effects of Visual Complexity and Scene Cuts on Viewer Attention*, analyzed 2,520 viewing experiences across 42 public service announcements.

It found that greater visual complexity had a negative delayed relationship with attentional synchrony, while scene cuts improved measured attentional focus.

This supports concise framing and intentional editing. It does not prove that a universal number of cuts per second maximizes YouTube retention.

Another study, *Effects of Continuity or Discontinuity in Actual Film Editing*, investigated how altered editing continuity affected viewers' eye movements.

Together, these studies support protecting visual comprehension while controlling pace.

Sources:

- [The Dynamic Effects of Visual Complexity and Scene Cuts on Viewer Attention](https://link.springer.com/article/10.1007/s11747-025-01137-x)
- [Effects of Continuity or Discontinuity in Actual Film Editing](https://journals.sagepub.com/doi/10.1177/0276237417744590)

The system should treat these findings as design evidence, not viral-performance guarantees.

---

# Part V — Camera Direction System

## 5. Camera goals

The camera should be:

- Smooth in its motion profile.
- Capable of high velocity.
- Motivated by narrative events.
- Visually readable.
- Consistent with the current cinematic aesthetic.
- Precisely synchronized with the animation and narration.

**Smooth movement and rapid movement are compatible.**

Smoothness concerns how velocity changes over time. Speed concerns the magnitude of velocity.

A camera can accelerate smoothly to a very high speed and decelerate smoothly before reaching its destination.

## 5.1 Camera movement modes

### Mode A — Controlled movement

Use when the viewer must study a detail, read a label, recognize a character, understand a mechanism, or interpret an expression.

Typical techniques include slow tracking, measured dolly movement, controlled orbiting, or stable framing.

A slow movement is not a failed movement. It is appropriate when the information requires visual stability.

### Mode B — Moderate cinematic movement

Use for ordinary narrative progression, environmental exploration, and following character actions.

This should usually be the default mode.

Typical techniques include gliding tracking shots, dolly moves, camera arcs, cranes, and smooth reframing.

### Mode C — Rapid cinematic movement

Use for large changes in location, sudden action, strong scale reveals, dramatic transitions, and moments when the movement itself is part of the explanation.

Examples include a fast camera descent through the ocean, a rapid pull-back from a microscopic object, or a camera following a fast-moving projectile.

The camera must accelerate and decelerate according to the intended effect.

High velocity should be used because it communicates something useful, not merely because fast movement is visually exciting.

## 5.2 Speed-ramp control

A rapid camera movement should commonly contain three stages:

**Acceleration:** The camera builds speed from the previous shot or position.

**Travel:** The camera reaches its main velocity and communicates distance, urgency, or transition.

**Deceleration:** The camera slows enough to establish the destination and let the viewer understand the next subject.

For smooth physical motion, the implementation should control the camera's velocity and acceleration and avoid sudden discontinuities.

A smootherstep interpolation may be suitable for standard moves. Long-distance rapid travel may require a custom velocity profile.

The implementation should not impose one easing curve on every movement.

## 5.3 Camera movement versus cuts

A continuous camera movement is preferable when the travel path conveys meaningful information.

A controlled cut is preferable when the movement between two viewpoints would add no useful information or would waste time.

Examples:

| Situation | Preferred technique |
|---|---|
| Rapid descent to show ocean depth | Fast continuous movement with appropriate speed ramp |
| Character reacts after arrival | Controlled reframe or cut |
| Explanation switches between unrelated locations | Controlled cut |
| Camera follows water through a pipe | Continuous tracking |
| Object is too small to understand | Controlled magnification or close-up |
| Sudden reveal behind an object | Motivated orbit or reframe |
| Large unexplained location jump | Cut with clear visual continuity |

The system must understand why a transition exists.

## 5.4 Perceptual movement verification

The existing camera implementation should be checked in screen space, not only world coordinates.

For each important move, measure:

- Subject size change.
- Subject position change.
- Visible background movement.
- Direction of movement.
- Camera acceleration.
- Occlusion and clipping.
- Ability to recognize the destination.
- Whether the movement reveals new information.
- Whether motion blur or rapid movement makes the shot unreadable.

For intentional push-ins, the AI should determine whether the subject becomes noticeably more prominent.

A candidate test range of approximately 10–25% apparent subject enlargement may be useful for some emphasis shots, but the correct value depends on framing, subject size, and the desired effect.

This is a provisional test range, not a universal rule.

## 5.5 Camera failure conditions

A proposed movement should fail verification if:

- It causes the subject to become unintentionally invisible.
- It creates abrupt orientation changes without a narrative reason.
- It passes through obstructing geometry without an intended transition.
- It moves quickly but reveals nothing meaningful.
- It produces a tiny, unnoticeable change when the shot calls for emphasis.
- It prevents the viewer from understanding important information.
- It causes unreadable labels or diagrams.
- It creates unnecessary repetitive camera motion.

Correction must target the actual failure.

Making every movement faster is not an acceptable general solution.

## 5.6 Sample ocean opening

The following is a directing demonstration, not a required template.

| Time | Narrative event | Camera | Sound |
|---|---|---|---|
| 0.0–1.0s | Introduce the impossible scenario | Recognizable character and ocean framing | Music establishes curiosity |
| 1.0–1.8s | Character teleports | Strong visual reveal and controlled reframe | Focal teleport cue |
| 1.8–4.2s | Establish extreme ocean depth | Fast, smooth camera descent with depth visualization | Focal entry effect and descending rush |
| 4.2–5.5s | Reveal the destination | Decelerate and establish the seabed | Reduce rushing effect |
| 5.5–7.0s | Show the character at depth | Stable or moderate movement | Supporting environmental audio |
| 7.0–10.0s | Introduce an important consequence | Purposeful close-up, comparison, or demonstration | Sound selected according to the event |

The character teleports to the destination. The camera's descent explains the scale of the journey rather than implying that the character physically travels down at the same speed.

The depth indicator is allowed under the user's current caption and label rules.

---

# Part VI — Sound Effect System

## 6. Main sound-system objective

The sound system must determine:

1. Whether an effect is needed.
2. What the effect should communicate.
3. How much attention it should receive.
4. What its acoustic properties should be.
5. Which source should produce it.
6. How it should synchronize with the picture.
7. How it should interact with narration and music.
8. Whether the result is acceptable.
9. Whether the asset should be saved for reuse.

This is a decision system, not merely a sound library.

## 6.1 Separation of responsibilities

### Sound Director

Determines the purpose of the sound, the event priority, timing, desired intensity, and whether an effect should exist.

### Sound Source Resolver

Finds or creates a suitable effect using existing generators, saved assets, approved online sources, or an optional AI sound generator.

### Sound Designer

Adapts duration, pitch, filtering, layering, spatial characteristics, and other properties to fit the event.

### Audio Mixer

Combines the effect with narration, music, and other audio.

### Audio Verifier

Checks whether the sound is appropriate, recognizable, correctly timed, audible, and compatible with the complete soundtrack.

These responsibilities can exist within one current audio pipeline. Separate agents are optional.

---

## 7. Sources of sound effects

The system should support four sourcing methods.

### 7.1 Procedural generation

The AI uses algorithms to synthesize a sound.

Suitable methods include:

- Oscillators.
- Filtered noise.
- Frequency modulation.
- Amplitude envelopes.
- Pitch sweeps.
- Additive synthesis.
- Resonant filters.
- Modal synthesis.
- Transient generation.
- Randomized parameters.
- Physical-model approximations.

**Preferred use:** Simple synthetic, tonal, electronic, abstract, and deliberately stylized sounds.

Examples include dings, beeps, UI clicks, notification tones, electronic sweeps, small synthetic impacts, cartoon boings, and science-fiction signals.

### 7.2 Saved recorded effects

The AI retrieves an approved sound recording from a local library.

**Preferred use:** Natural, mechanical, environmental, and material-specific events.

Examples include realistic water splashes, glass breaking, car crashes, metal impacts, footsteps, wind, and machinery.

These recordings should already have been checked for acoustic quality and permitted use.

### 7.3 Online sourcing

When no suitable approved asset exists, the system searches approved sound libraries.

It should retrieve sound metadata, check licensing, compare candidates, download the best acceptable asset, and inspect it before use.

This source should be used selectively, not on every production.

### 7.4 AI-generated effects

A specialized audio-generation model can create sound effects from natural-language descriptions.

This is useful for bespoke events or complex sounds that existing generators cannot reproduce convincingly.

However, the model's output must meet the same quality and licensing requirements as other sources.

AI generation should not be selected merely because it is available.

---

## 8. The source-selection rules

A sound should not be classified solely by its name.

For example, "bubble" could mean a realistic underwater stream or a cartoon popping sound.

The correct source depends on its required acoustic properties.

### Recommended decision criteria

| Criterion | Effect on source choice |
|---|---|
| Tonal simplicity | Favors procedural generation |
| Complex physical interaction | Favors recorded audio |
| Natural irregularity | Favors recordings |
| Fictional event | Favors generation or hybrid design |
| Exact duration required | Favors parametric generation or editable source |
| Realism required | Favors a suitable real recording |
| Stylized aesthetic | May favor procedural sound |
| Existing approved asset | Favors reuse if quality is sufficient |
| Missing appropriate recording | Favors generation, hybrid construction, or online search |
| High narrative importance | Requires stricter quality verification |

The system should first check existing assets and generators, but the existence of an asset does not guarantee that it is suitable.

A low-quality cached splash should not be preferred over a high-quality recording solely to avoid downloading.

## 8.1 Generated sound categories

Recommended procedural presets include:

| Category | Sound types |
|---|---|
| Interface | Click, select, confirm, reject, hover |
| Notifications | Ding, chime, alert, warning |
| Electronic | Beep, chirp, buzz, scanner tone |
| Information | Counter tick, measurement cue, progress signal |
| Cartoon | Boing, spring, zip, squeak |
| Synthetic motion | Electronic sweep, short riser, descending tone |
| Simple impacts | Tonal thump, synthetic punch, bass pulse |
| Science fiction | Energy pulse, laser tone, synthetic activation |
| Abstract emphasis | Stinger, short tonal accent, shimmer |
| Rhythmic | Countdown, repeated electronic pulse |
| Musical signaling | Short bell, achievement tone, brief synthesized sting |

Each generator should expose useful parameters rather than producing only one fixed sound.

For example, a ding generator may support duration, fundamental frequency, harmonic brightness, decay, intensity, and variation seed.

A reusable procedural preset stores its synthesis recipe and parameters, not only one output WAV file.

## 8.2 Recorded sound categories

The local library should eventually support the following categories.

| Category | Common reusable effects |
|---|---|
| Water | Splash, small splash, water entry, pouring, flowing, dripping, bubbling, underwater rush |
| Weather | Rain, thunder, gusts, storms, hail |
| Fire | Ignition, crackling, flames, burning materials |
| Glass | Shattering, cracking, clinking, falling fragments |
| Metal | Impact, ringing, bending, scraping, breaking |
| Wood | Cracking, snapping, creaking, falling objects |
| Stone and concrete | Cracking, debris, collapsing, heavy impact |
| Vehicles | Engine start, acceleration, braking, skidding, collision |
| Aircraft | Engine noise, propellers, flyovers, rotor noise |
| Boats | Hull movement, water contact, engine, ropes |
| Machinery | Motors, gears, mechanical engagement, grinding, mechanical failure |
| Footsteps | Wood, concrete, gravel, grass, sand, snow, mud, metal |
| Human actions | Breathing, gasping, falls, clothing movement, physical impacts |
| Animals | Calls, movement, wings, insects, livestock |
| Doors and objects | Opening, closing, locks, hinges, drawers, tools |
| Electronics | Electrical discharge, switches, fans, device motors |
| Nature | Wind, vegetation, forests, rivers, caves, falling rocks |
| Destruction | Glass debris, falling structures, impacts, explosions |
| Sports and toys | Balls, wheels, toy mechanisms, sports equipment |
| Ambience | City, traffic, factory, crowd, forest, interior room, underwater environment |

This is a capability taxonomy, not a requirement to download every category immediately.

The library should prioritize sounds that recur in actual productions.

A controlled initial library of roughly 100–200 high-quality recordings is a possible starting target. The number should be adjusted based on existing assets and measured usage.

## 8.3 Hybrid sound categories

Hybrid effects can combine recorded and synthetic components.

Examples include:

- Teleportation: synthetic energy movement plus a physical transient.
- Explosion: recorded blast plus designed low-frequency emphasis.
- Underwater descent: recorded rush combined with synchronized intensity shaping.
- Fictional machinery: real motor texture plus electronic modulation.
- Giant footsteps: recorded impact plus controlled low-frequency weight.
- Magic: recorded textured material plus synthetic shimmer.
- Fast vehicle transition: recorded engine plus designed motion accent.

Hybrid construction should be used only when it produces a clear improvement.

More layers do not automatically create a better effect.

---

# Part VII — Sound-Effect Priority and Attention

## 9. Event priority system

Every proposed sound should receive a priority based on its narrative role.

| Priority | Meaning | Expected behavior |
|---|---|---|
| 0 | Unnecessary | Omit |
| 1 | Background | Very subtle or optional |
| 2 | Supporting | Audible but subordinate |
| 3 | Focal | Clearly recognizable and intentionally prominent |

These are relative priority categories, not fixed decibel levels.

The same sound can receive different priorities depending on the scene.

## 9.1 Example: underwater bubbles

A character surrounded by small bubbles while the narration explains pressure may require a low-priority bubbling effect.

The effect supports the underwater context without drawing significant attention.

If the camera instead focuses on an important stream of escaping air, the bubbling may become a focal event.

The sound source might remain the same, but the timing, prominence, duration, and mix change.

## 9.2 Example: boat creaking

A small boat creaking while the viewer focuses on an ocean teleportation scenario is normally unnecessary.

The boat is context, not the story's current focal event.

The system should not automatically play creaks merely because a boat exists in the scene.

If the video instead concerns a boat about to break, the creaking may become a key narrative sound.

## 9.3 Example: water entry

A rapid camera entry into the ocean is a visually important transition.

A water-entry recording could create a strong initial accent, followed by an underwater rushing texture.

The system should select the effect because it emphasizes the transition, not simply because a camera crosses a water surface.

## 9.4 Priority decision questions

For every proposed effect, the Sound Director should determine:

1. Is the sound tied to the current visual focus?
2. Does it help explain an action or consequence?
3. Does it add useful emotional emphasis?
4. Is it redundant with another effect?
5. Would its removal reduce clarity or impact?
6. Could it distract from narration?
7. Is another sound already occupying the same attention role?
8. Does the event justify a recorded, generated, or hybrid effect?

If the effect adds no meaningful value, omit it.

---

# Part VIII — Exact Sound-Sourcing Workflow

## 10. Stage 1: Create the sound requirement

The Sound Director produces a structured requirement for each approved sound event.

The requirement should contain:

| Field | Purpose |
|---|---|
| Event ID | Unique identity |
| Shot ID | Associated shot |
| Start and end time | Timing |
| Visual event | What happens |
| Narrative purpose | Why the effect is needed |
| Priority | Background, supporting, or focal |
| Sound description | Required acoustic event |
| Realism level | Realistic, stylized, or synthetic |
| Duration | Target effect duration |
| Intensity envelope | How energy changes over time |
| Perspective | Near, distant, interior, underwater, etc. |
| Source preference | Procedural, recorded, AI-generated, or hybrid |
| Avoid characteristics | Unwanted sounds or behaviors |

For example:

**Event:** Rapid ocean entry  
**Priority:** 3  
**Required effect:** Strong water entry followed by turbulent underwater motion  
**Realism:** Realistic with cinematic emphasis  
**Duration:** Approximately 1.5 seconds  
**Perspective:** Camera-associated  
**Avoid:** Cartoon plops, repeated decorative splashes

The final parameters should be synchronized with the actual animation.

## 10.1 Stage 2: Search existing sources

Search:

- Approved recorded assets.
- Existing procedural generators.
- Existing generated presets.
- Approved hybrid recipes.
- Approved music or sound-design accents, when relevant.

Use semantic metadata, not only exact filenames.

A query for "heavy water entry" should locate relevant recordings even if the file is named "large splash near microphone."

## 10.2 Stage 3: Evaluate suitability

Candidate sounds must pass licensing and technical checks before quality ranking.

The system can then evaluate candidates using acoustic fidelity, narrative suitability, timing flexibility, mix compatibility, and production efficiency.

A proposed initial scoring model is:

| Criterion | Suggested weight |
|---|---:|
| Acoustic accuracy or intended stylization | 30% |
| Narrative suitability | 25% |
| Timing compatibility | 15% |
| Recognizability and clarity | 15% |
| Mixing compatibility | 10% |
| Reuse efficiency | 5% |

The weights are engineering starting points, not validated audience-retention weights.

Licensing is a mandatory pass/fail condition, not a weighted preference.

If no candidate satisfies minimum quality, the system must use an alternative production method.

## 10.3 Stage 4: Produce or obtain the sound

For simple synthetic effects, generate the sound using the existing procedural system.

For realistic effects, prefer an approved recording.

For missing recordings, search authorized external providers.

For complex fictional events, consider procedural composition, specialized AI generation, or hybrid construction.

Do not introduce a new sound generator when an existing generator can meet the required quality.

## 10.4 Stage 5: Adapt the sound

Permitted processing may include:

- Cropping and fades.
- Gain adjustment.
- Filtering and equalization.
- Pitch adjustment where appropriate.
- Time adjustment within acceptable quality limits.
- Stereo positioning.
- Distance treatment.
- Reverberation.
- Layering.
- Transient shaping.
- Variation between repeated uses.

Processing must not destroy the acoustic identity of an important realistic event.

For example, stretching a short splash to several seconds may sound unnatural. A suitable longer recording or layered water sequence would be preferable.

## 10.5 Stage 6: Mix and verify

Evaluate the sound together with the active narration and music.

Verify that the sound is recognizable, appropriately prominent, synchronized, and not masking speech.

Do not rely on isolated playback alone.

## 10.6 Stage 7: Cache accepted assets

Save reusable sounds in the existing asset library when appropriate.

Each asset should include source metadata, quality information, licensing data, and suitable use cases.

One-off intermediate files should not automatically become permanent presets.

---

# Part IX — Online Sourcing, Licensing, and Asset Management

## 11. Approved-source policy

The online sourcing system must use a controlled list of providers.

Potential sources include:

| Provider | Intended use | Important condition |
|---|---|---|
| [YouTube Audio Library](https://support.google.com/youtube/answer/3376882) | YouTube music and SFX | Check the specific asset's attribution requirements |
| [Sonniss GDC Bundle](https://gdc.sonniss.com/) | High-quality recorded effects | Preserve the applicable bundle license and restrictions |
| [Freesound](https://freesound.org/) | Diverse recordings | Check each asset's Creative Commons license and API-use terms |
| [Pixabay Sound Effects](https://pixabay.com/sound-effects/) | General recordings | Check current content terms and any asset-specific restrictions |
| Licensed commercial libraries | Specialized professional effects | Verify the purchased license |

Important licensing findings:

- The YouTube Audio Library provides music and sound effects intended for YouTube use, with attribution requirements depending on the item.
- Sonniss's current GDC bundle license permits specified commercial audiovisual uses, subject to its terms.
- Freesound offers different Creative Commons licenses. Its API has separate commercial-use restrictions.
- Pixabay permits many audiovisual uses but restricts standalone redistribution.
- The BBC Sound Effects Archive's free-use terms do not generally authorize monetized commercial use without a suitable license.

Sources:

- [YouTube Audio Library terms](https://support.google.com/youtube/answer/3376882)
- [Sonniss GDC license](https://sonniss.com/gdc-bundle-license/)
- [Freesound API terms](https://freesound.org/docs/api/terms_of_use.html)
- [Freesound FAQ](https://freesound.org/help/faq/)
- [Pixabay terms](https://pixabay.com/service/terms/)
- [BBC commercial licensing](https://sound-effects.bbcrewind.co.uk/licensing)

The AI must not assume that all publicly downloadable audio is safe to use commercially.

## 11.1 License and provenance metadata

Each externally sourced asset should record:

- Unique asset ID.
- Original filename.
- Source URL.
- Provider.
- Creator.
- License type and version.
- Attribution requirements.
- Commercial-use permission.
- Redistribution restrictions.
- License verification date.
- Download date.
- File hash.
- Duration and sample rate.
- Sound category.
- Quality status.
- Approved usage conditions.

This information must persist when the asset is reused.

If attribution is required, the production system should include the correct attribution in the video's publishing metadata.

## 11.2 Sound taxonomy

The system should use consistent classification and metadata naming.

The [Universal Category System](https://universalcategorysystem.com/) is a useful reference for organizing sound effects into standardized categories.

The knowledge base does not need to adopt the entire taxonomy if its existing system already provides equivalent searchable metadata.

## 11.3 Caching policy

Recommended cache states:

**Candidate:** Downloaded or generated but not yet approved.

**Approved:** Verified for quality, relevance, rights, and reuse.

**Rejected:** Unsuitable or not legally cleared.

**Temporary:** Required only for the current production.

Only approved assets may enter the permanent reusable library.

Store temporary files in the designated knowledge-base workspace. Remove temporary intermediates when no longer needed, subject to active-job and recovery checks.

Do not delete approved reusable assets during temporary-file cleanup.

## 11.4 Duplication control

The asset registry should identify duplicates using file hashes and acoustic similarity where necessary.

Different variations of the same event should be preserved when they offer meaningful production value.

A splash recording with a different intensity or microphone perspective is not automatically a redundant duplicate.

---

# Part X — Audio Mixing and Audibility

## 12. The problem with fixed sound levels

The original repository uses per-event gain values and a standard reduction for many sound effects.

Its sample `sfx.py` defines a general event adjustment of −6 dB.

Its `mix.py` contains music ducking and final loudness processing.

These mechanisms are useful, but they do not establish that the final balance is appropriate for every video.

A sound may be inaudible because it is too quiet, because another sound masks it, or because its frequency content is poorly suited to the playback device.

Therefore, the system must evaluate sound prominence perceptually, not only numerically.

## 12.1 Audio hierarchy

The mixer should normally prioritize:

1. Narration intelligibility.
2. Focal sound effects at important events.
3. Supporting sound effects.
4. Background music.
5. Optional environmental ambience.

This is a hierarchy of attention, not a permanent loudness ranking.

A brief focal impact may temporarily exceed narration in peak level without making speech unintelligible.

## 12.2 Music ducking

Ducking reduces the level of a competing sound when another sound requires attention.

The original system already uses narration-based ducking.

The proposed improvement is selective, event-aware ducking.

For example, a strong water-entry effect may justify reducing competing music briefly.

However, the system should not create a narration pause to showcase the effect.

The narration must remain continuous according to the user's existing pacing rules.

## 12.3 Spectral masking

Masking occurs when one sound makes another sound harder to hear, particularly when they occupy similar frequency or temporal regions.

A quiet bubble effect might be clearly audible when music is sparse but disappear beneath dense percussion.

The correct response is not necessarily increasing the bubble effect's gain.

The mixer might instead reduce competing musical energy, choose a different bubbling recording, or omit the bubble sound if it is unnecessary.

Source: [Audio Engineering Society — Dialogue Intelligibility](https://aes.org/resources/audio-topics/loudness-project/dialogue-intelligibility/).

## 12.4 Loudness measurement

Relevant measurements include:

- Integrated loudness.
- Short-term loudness.
- Momentary loudness.
- True peak.
- Loudness range.
- Local voice-to-background relationship.
- Transient prominence.

ITU-R BS.1770 provides standardized loudness and true-peak measurement algorithms.

EBU R128 and its short-form supplement provide additional measurement guidance.

These standards are useful for QA, but broadcast loudness targets should not automatically be treated as mandatory YouTube Shorts targets.

Sources:

- [ITU-R BS.1770](https://www.itu.int/rec/R-REC-BS.1770/en)
- [EBU R128](https://tech.ebu.ch/publications/r128)
- [EBU R128 short-form supplement](https://tech.ebu.ch/publications/r128s1)

## 12.5 Final-mix tests

The final soundtrack should undergo:

| Test | Purpose |
|---|---|
| Speech intelligibility | Check that narration remains understandable |
| Focal-effect audibility | Verify important events are clear |
| Masking analysis | Detect competition between audio layers |
| Peak analysis | Prevent clipping and excessive peaks |
| Loudness analysis | Detect inconsistent overall and local loudness |
| Timing verification | Ensure effects match visual events |
| Stereo and mono checks | Detect phase and downmix problems |
| Phone-speaker evaluation | Check practical listening quality |
| Repetition review | Detect excessive reuse of identical effects |
| Artistic listening review | Detect unnatural sounds and poor musical transitions |

An effect should not pass solely because its peak level is high.

Likewise, a final mix should not pass solely because its integrated LUFS value matches a target.

---

# Part XI — Music System

## 13. Why music should remain part of the workflow

The user raised the possibility that automatic music selection may be too difficult or may sound robotic.

That concern is valid, but removing music would eliminate a useful narrative tool.

Research shows that music can influence how viewers interpret characters, situations, and emotional developments.

For example, *How Soundtracks Shape What We See* found that different musical scores changed viewers' interpretation of the same movie scene.

Source: [Frontiers in Psychology research](https://pmc.ncbi.nlm.nih.gov/articles/PMC7575867/).

The recommendation is to retain music while improving its composition and directing systems.

## 13.1 Separate music quality from music direction

Two different problems must be evaluated.

**Composition quality:** Does the music sound convincing, coherent, and musically developed?

**Narrative alignment:** Does the music support the correct mood and energy at the appropriate moments?

A technically sophisticated AI music generator can still select the wrong mood.

A simple composition can still work well if its musical development is carefully synchronized with the story.

Both dimensions require evaluation.

## 13.2 Original repository music limitations

The original `music.py` is strongly tied to the bridge scenario.

It uses a military-march structure, specific instrumentation, rhythmic events synchronized with marching soldiers, and sections designed for the example story.

This is proof that the reference contains music-generation machinery.

It is not proof that the customized knowledge base currently contains a general music director suitable for many topics.

The audit must examine whether the user's later modifications already generalized that system.

If they did, preserve the newer implementation.

## 13.3 Adaptive music

Adaptive music changes its arrangement according to the narrative.

For prerecorded videos, the system can calculate these changes during production rather than at playback time.

Two useful methods are:

### Horizontal restructuring

The music changes between compatible sections.

For example:

Curiosity → Escalation → Discovery → Consequence → Resolution.

The sections should share enough musical identity to feel like one coherent score.

### Vertical layering

The music adds or removes synchronized instruments or textures.

For example:

A quiet harmonic foundation becomes more energetic when percussion is added, then becomes more restrained by reducing layers.

These approaches are established in interactive audio production, including FMOD and Wwise.

References:

- [FMOD Studio documentation](https://www.fmod.com/docs/2.04/studio/)
- [Berklee — Music Composition and Preparation for Video Games](https://online.berklee.edu/courses/music-composition-and-preparation-for-video-games)

## 13.4 Proposed music decision process

The Music Director should determine:

1. The overall emotional identity.
2. The intended energy level.
3. The important narrative turning points.
4. Whether an existing musical theme is suitable.
5. The required tempo and instrumentation.
6. The degree of musical variation.
7. How to support focal sound effects.
8. How to preserve narration intelligibility.
9. How the music should end.

Music should generally follow major narrative changes, not every camera cut.

A sound effect may follow an individual action. Music should more often support the broader emotional structure.

## 13.5 Music-source options

### Option A — Procedural composition

Advantages:

- Accurate timing.
- Editable notes.
- Adjustable instruments.
- Reproducible arrangements.
- Easy synchronization with the timeline.

Limitations:

- Synthetic instruments may sound artificial.
- Repeated patterns may become mechanical.
- Complex compositions require substantial musical logic.

### Option B — AI-generated music

Advantages:

- Potentially richer musical texture.
- More varied instrumentation.
- Greater stylistic range.

Limitations:

- Exact timing may be difficult.
- Stems or editable sections may be unavailable.
- Musical continuity may vary.
- Licensing and commercial rights must be verified.

### Option C — Curated music library

Advantages:

- Predictable sound quality.
- Established musical structure.
- Fast reuse.

Limitations:

- Less flexible timing.
- Mood changes may be difficult.
- Exact synchronization with important events may require editing.

### Option D — Hybrid adaptive music

Use a suitable musical foundation from one source, then adapt it with approved layers, transitions, or generated accents.

This is the recommended long-term design when the current implementation supports it.

It can combine reliable musical quality with more precise synchronization.

## 13.6 Music consistency across different topics

The user wants one consistent video style across different subject matter.

Musical consistency does not require every video to use the same melody or mood.

The system should preserve a recognizable production character through instrumentation families, mixing, musical density, and general sonic quality.

Different topics can still use different emotional progressions.

A hypothetical ocean video may need curiosity and suspense.

A comedy video may need light rhythmic energy.

A mechanical explanation may need a neutral but engaging pulse.

The system should select different arrangements within a consistent audio identity.

## 13.7 Preventing robotic music

Verification should examine:

- Phrase structure.
- Repetition.
- Harmonic coherence.
- Musical development.
- Instrument realism.
- Rhythmic variation.
- Transitions.
- Matching energy and mood.
- Endings.
- Competition with narration.

The system should not accept a musical score simply because it lasts exactly 60 seconds.

It must sound like a planned composition rather than unrelated loops placed end to end.

## 13.8 Music failure alternatives

| Problem | Alternative |
|---|---|
| Procedural music sounds artificial | Improve the instrument source or use an approved recording |
| AI music lacks exact synchronization | Edit compatible sections or use stems |
| Music changes too often | Reduce the number of emotional transitions |
| Music is repetitive | Change arrangement or musical development |
| Music competes with speech | Rebalance, reduce density, or change orchestration |
| No appropriate generated track | Search an approved music library |
| Music source is legally uncertain | Reject it |
| Music quality remains poor | Use a simpler verified musical arrangement |

Removing background music should be a deliberate exceptional creative decision, not the default response to inadequate generation.

---

# Part XII — Combined Audio Direction

## 14. A shared audiovisual timeline

The camera, narration, SFX, and music should use a common event timeline.

Each significant event should include:

- Narrative meaning.
- Spoken words.
- Visual action.
- Camera operation.
- Shot timing.
- Sound-effect requirements.
- Musical intensity.
- Expected visual emphasis.
- Expected audio emphasis.

This avoids independent systems making conflicting decisions.

For example, the music should not accidentally produce a loud accent while the voice explains a critical fact and the SFX system plays a focal crash.

## 14.1 Example audio cue plan

| Event | SFX | Priority | Music behavior |
|---|---|---:|---|
| Character appears on boat | No automatic boat creaks | 0 | Establish curiosity |
| Teleportation | Generated or hybrid teleport cue | 3 | Brief controlled emphasis |
| Camera enters water | Recorded water-entry effect | 3 | Make room for the impact |
| Camera descends | Underwater rush | 2–3 | Support movement intensity |
| Character surrounded by bubbles | Subtle recorded bubbling | 1 | Continue current musical phrase |
| Darkness increases | No mandatory effect | 0 | Reduce musical brightness or density if appropriate |
| Important discovery | Selected focal sound | 3 | Support reveal |
| Final explanation | Only useful supporting effects | 0–2 | Resolve the composition |

The timeline must remain editable.

If a visual event changes, the corresponding audio cue must be reconsidered rather than remaining at an outdated timestamp.

---

# Part XIII — Verification of Existing and Missing Capabilities

## 15. The central audit rule

**Never assume that a system is absent, complete, correct, or compatible until verified.**

This applies to the original GitHub repository and the user's modified knowledge base.

The system must check the complete active instruction hierarchy, including supporting files, references, source code, configurations, templates, and generated production artifacts where available.

Keyword searches alone are insufficient.

A feature can exist under a different name.

A written instruction can also exist without a working implementation.

## 15.1 Pre-change verification: two independent passes

### Verification A1 — Instruction and architecture audit

Locate existing instructions for the proposed capability.

Determine:

- What behavior the instructions require.
- Which instructions have priority.
- Whether equivalent rules exist elsewhere.
- Whether rules conflict.
- Which other systems depend on them.
- Whether the proposed behavior aligns with the user's current requirements.

### Verification A2 — Implementation and behavior audit

Inspect source code and run relevant non-destructive tests.

Determine:

- Whether the capability is implemented.
- Whether the implementation is called during normal production.
- Whether the output matches the instructions.
- Whether it works for more than the original example.
- Whether the observed problem is reproducible.

Only after these checks may the AI decide what needs to change.

## 15.2 Decision matrix

| Audit result | Required action |
|---|---|
| Missing instructions and missing implementation | Add the smallest compatible capability if in scope |
| Instructions present, implementation missing | Implement the existing contract without duplicating instructions |
| Implementation present, instructions missing | Document how to invoke and use the existing implementation |
| Instructions and implementation present, behavior correct | Preserve unchanged |
| Instructions and implementation present, behavior wrong | Diagnose and correct the responsible component |
| Duplicate instructions | Resolve precedence and consolidate only when safe |
| Conflicting instructions | Preserve the newest applicable user requirement |
| Missing feature from original GitHub | Evaluate usefulness, equivalence, scope, dependencies, and licensing |
| Feature missing but outside modification scope | Record proposed restoration without changing protected systems |
| Feature uses a different architecture | Accept equivalence if it passes the same behavioral tests |
| Feature untestable | Mark unverified rather than claiming success |

## 15.3 Post-change verification: two independent passes

### Verification B1 — Source and scope audit

Review the complete diff.

Verify:

- Only approved files changed.
- No unrelated formatting or refactoring occurred.
- Existing behavior was not unintentionally removed.
- Duplicate instructions were not introduced.
- Dependencies and instruction references remain valid.
- Protected visual systems remain unchanged.
- Existing user modifications remain intact.

### Verification B2 — Behavioral and regression testing

Generate test outputs and verify:

- The new behavior actually works.
- The intended problem has improved.
- Other directing capabilities still work.
- Audio and video remain synchronized.
- The output remains within 50–70 seconds.
- Narration continuity is preserved.
- Sound effects are correctly prioritized.
- Music remains coherent.
- The original visual identity remains unchanged.

A successful code review does not replace behavioral verification.

A successful visual preview does not replace source-diff verification.

Both are mandatory.

---

# Part XIV — Missing-Feature Recovery from the Original Repository

## 16. Reference migration requirements

The original GitHub repository must serve as a comparison baseline.

The user explicitly requires that useful original features are not accidentally omitted from the customized knowledge base.

The correct process is:

1. Establish the exact original reference revision.
2. Inventory every original file and capability.
3. Inventory every customized file and capability.
4. Build a source-to-target feature mapping.
5. Confirm functional equivalence.
6. Identify missing capabilities.
7. Determine scope and compatibility.
8. Import or adapt missing in-scope capabilities.
9. Verify dependencies and behavior.
10. Document protected capabilities requiring separate authorization.

## 16.1 Feature parity matrix

The audit should produce a matrix similar to the following.

| Reference capability | Original status | Customized status | Action |
|---|---|---|---|
| Main production instructions | Verified | Unknown | Compare instructions and precedence |
| Topic and fact sourcing | Verified | Unknown | Check existing research workflow |
| Script structure | Verified | Unknown | Preserve current improved format if sufficient |
| Word-level narration timing | Verified | Unknown | Restore if missing and compatible |
| Shot definitions | Verified | Unknown | Inspect and preserve or improve |
| Camera keyframes | Verified | Unknown | Inspect actual camera behavior |
| Smooth camera interpolation | Verified | Unknown | Verify existing implementation |
| Fast-movement support | Limited/general capability unclear | Unknown | Test and extend only if needed |
| Controlled cuts | Verified | Unknown | Verify decision rules |
| Crossfades and flashes | Verified | Unknown | Check existing transitions |
| Story/world timing | Verified | Unknown | Check synchronization |
| Character animation | Verified | Unknown | Protected; audit only |
| Environment rendering | Verified | Unknown | Protected; audit only |
| Character shading | Verified | Unknown | Protected; audit only |
| Outlines | Verified | Unknown | Protected; audit only |
| Depth of field | Verified | Unknown | Protected; audit only |
| Lighting and grading | Verified | Unknown | Protected; audit only |
| Procedural SFX | Verified | Unknown | Inspect and test |
| Recorded SFX library | Not established in original | Unknown | Add only if absent and needed |
| Online SFX sourcing | Not established in original | Unknown | Add only if absent and needed |
| SFX priority decisions | Partial/example-specific | Unknown | Verify and improve |
| Music generation | Verified | Unknown | Inspect generality and quality |
| Adaptive music | Example-specific arrangement present | Unknown | Verify and improve |
| Audio mixing | Verified | Unknown | Verify with final-mix tests |
| Loudness measurement | Verified | Unknown | Preserve if effective |
| Still-frame testing | Verified | Unknown | Restore or adapt if useful |
| Contact-sheet comparison | Verified | Unknown | Restore or adapt if useful |
| Frame-level QA | Verified | Unknown | Restore or adapt if useful |
| Agent sandbox/merge workflow | Verified in instructions/utilities | Unknown | Evaluate compatibility |
| Reference analysis reports | Verified | Unknown | Preserve as research material when appropriate |
| Disk and temporary-file guidance | Verified | Unknown | Check current storage settings |

The customized status must remain "Unknown" until evidence is collected.

## 16.2 Conditional import rules

If a useful original capability is missing, first identify its direct dependencies.

Do not copy a source file without understanding its relationship to the current code.

For example, importing an original camera timeline that expects bridge-specific coordinates would not automatically create a general-purpose camera director.

Similarly, copying the original military-march composition would not provide an adequate music director for every topic.

The AI must extract or adapt the useful capability and preserve the current architecture.

## 16.3 Protected restoration requests

If the reference contains a useful rendering or character feature that the customized system lacks, it should be reported separately.

The report should explain:

- What is missing.
- Why the capability may be useful.
- How it works in the original.
- Whether the current system has an equivalent.
- What modification would be necessary.
- Whether the modification violates the current scope.
- What approval would be required.

This ensures that the original repository has been fully considered without violating the protected-system requirement.

## 16.4 Reference completeness cannot guarantee suitability

The complete original repository is not automatically the ideal target.

Some features are tied to a specific story. Others are specific to a visual style that may already have been improved.

The correct success condition is:

**Every original capability has been evaluated, every applicable in-scope capability has been preserved or restored, and every out-of-scope difference has been documented.**

Do not claim complete implementation parity while protected discrepancies remain unresolved.

---

# Part XV — Current Unknowns and Required Investigations

## 17. Uncertainty register

The following matters cannot be confirmed without access to the latest customized knowledge base and representative generated videos.

| Unknown | Required investigation | Action if absent or inadequate |
|---|---|---|
| Current knowledge-base structure | Inventory directories and active instruction files | Build a reliable component map |
| Latest instruction precedence | Trace entry points and referenced files | Resolve conflicting directing instructions |
| Camera direction rules | Locate all camera-related instructions | Improve existing rules or add missing guidance |
| Camera implementation | Inspect keyframe and interpolation code | Correct only necessary behavior |
| Rapid camera movement | Test high-velocity paths | Add suitable movement profiles if unsupported |
| Cut-selection logic | Inspect shot planning | Improve decision criteria |
| Pacing system | Trace narration and visual timing | Preserve continuous speech while improving visual progress |
| Captions and labels | Locate current override | Preserve permission and check implementation |
| Narrative planning | Inspect topic-to-script workflow | Improve joint visual/narration planning |
| Sound generator quality | Listen to isolated and mixed outputs | Keep, refine, or selectively replace weak sounds |
| Recorded audio assets | Search local library and metadata | Introduce missing sourcing capability if needed |
| Online sourcing | Inspect approved providers and access methods | Add controlled sourcing if absent |
| SFX selection rules | Trace cue decisions | Introduce narrative priority logic if missing |
| SFX levels | Analyze original and final audio stems | Correct masking, gain, or timing problems |
| Music generation | Inspect composition and instrument systems | Generalize or improve only where necessary |
| Adaptive music behavior | Analyze score against narrative beats | Add compatible musical transitions where missing |
| Audio caching | Check existing cache and asset storage | Improve reuse and provenance |
| Licensing | Inspect source records | Introduce required verification controls |
| Existing test-video workflow | Inspect animatic generation | Add only missing directing checks |
| Final QA | Inspect code and reports | Extend tests where current coverage is insufficient |
| Original reference completeness | Map all 98 reference files | Report every missing or superseded item |
| Rendering compatibility | Run baseline regression tests | Avoid unrelated modifications |
| Resource limitations | Measure actual rendering, storage, and audio-generation costs | Select compatible implementations |

No conclusion should be invented for any unresolved item.

## 17.1 Required evidence for resolving uncertainty

The audit should collect:

- Current source files.
- Current instruction files.
- File hashes.
- Active configuration.
- Dependency information.
- Existing video samples.
- Existing sound stems where available.
- Existing QA reports.
- Execution logs when relevant.
- Representative narration and word timing.
- The exact original reference revision.

If these materials are unavailable, the final audit must state which conclusions remain unverified.

---

# Part XVI — Complete Implementation Action Plan

## 18. Phase 0 — Establish a protected baseline

Before any modifications:

1. Identify the latest active knowledge-base directory.
2. Record the exact source revision where possible.
3. Create a recoverable snapshot.
4. Hash the active files.
5. Record the current configuration.
6. Identify protected files and folders.
7. Preserve existing assets.
8. Verify the snapshot can be restored.
9. Establish the current production workflow.
10. Record baseline video and audio performance.

**Exit condition:** The current state can be restored, and no files have been modified.

## 18.1 Phase 1 — Complete reference audit

Inspect all 98 original repository files.

Build a manifest containing the source path, function, dependencies, scope, compatibility, and import restrictions.

Pay special attention to camera timing, audio synthesis, sound mixing, music composition, QA tools, and reference reports.

**Exit condition:** No original file or capability remains unclassified.

## 18.2 Phase 2 — Current knowledge-base audit

Inspect every relevant current file.

Follow references from the main entry point into nested instructions, source files, presets, and supporting documentation.

Perform both instruction-level and implementation-level verification.

**Exit condition:** Every proposed directing/audio capability has a documented current status.

## 18.3 Phase 3 — Compare original and customized features

Create the feature parity matrix.

Identify original features that are present, missing, modified, replaced, superseded, conflicting, or protected.

Do not import anything yet.

**Exit condition:** Every original capability has a documented disposition.

## 18.4 Phase 4 — Identify actual defects

Reproduce the reported problems using representative videos.

Inspect:

- Five-second boat opening.
- Weak camera changes.
- Unnecessary narration.
- Missing visual progression.
- Weak focal effects.
- Inappropriate incidental sounds.
- Music quality and transitions.

Determine whether each problem is caused by instructions, implementation, source quality, timing, mixing, or another factor.

**Exit condition:** Each proposed modification has evidence supporting its necessity.

## 18.5 Phase 5 — Produce a minimal change plan

For each confirmed problem, document:

- Responsible component.
- Existing behavior.
- Desired behavior.
- Proposed change.
- Allowed files.
- Dependencies.
- Expected improvement.
- Regression risks.
- Verification method.
- Rollback method.

Select the smallest compatible modification.

**Exit condition:** No proposed change requires unauthorized modification of a protected system.

## 18.6 Phase 6 — Improve visual direction

Improve or add only missing rules for:

- Visual-event planning.
- Meaningful progression.
- Camera movement selection.
- Movement intensity.
- Rapid camera travel.
- Controlled cuts.
- Transitions.
- Visual emphasis.
- Narration alignment.

Do not change character or environment appearance.

**Exit condition:** The director can independently create purposeful camera and shot plans across different topics.

## 18.7 Phase 7 — Improve sound direction

Verify or implement:

- Event priority classification.
- Sound necessity decisions.
- Acoustic requirements.
- Source selection.
- Redundancy suppression.
- Cue timing.
- Focal versus supporting effects.
- Final-mix relevance.

**Exit condition:** Important sounds receive appropriate emphasis, while unnecessary sounds are omitted.

## 18.8 Phase 8 — Improve sound sourcing

Preserve existing procedural generators that meet quality requirements.

Add or improve only missing capabilities for:

- Saved recorded effects.
- Approved online searching.
- Download validation.
- Source metadata.
- Licensing.
- Reusable presets.
- Sound caching.
- Hybrid sound construction.
- Optional AI audio generation.

**Exit condition:** The system can obtain a suitable, legally usable effect without unnecessary generation or downloads.

## 18.9 Phase 9 — Improve music direction

Inspect the current music system before modification.

Improve only the missing or ineffective capabilities for:

- Mood selection.
- Musical continuity.
- Arrangement development.
- Adaptive intensity.
- Story synchronization.
- Instrument quality.
- Music-source selection.
- Narration compatibility.

**Exit condition:** Music follows the narrative without becoming repetitive, disconnected, or excessively distracting.

## 18.10 Phase 10 — Improve audio QA

Extend existing checks to evaluate:

- Focal sound audibility.
- Narration masking.
- Sound relevance.
- Cue synchronization.
- Music transitions.
- Loudness and peaks.
- Device compatibility.
- Unnecessary effect density.

**Exit condition:** The QA process detects both technical and relevant artistic audio failures.

## 18.11 Phase 11 — Extend the existing animatic verification

Retain the established bounding-box test-video workflow.

Where necessary, add support for:

- Shot duration.
- Camera paths.
- Camera speed profiles.
- Planned cuts.
- Visual-event markers.
- Narration alignment.
- Sound cue markers.
- Music intensity markers.
- Overlay timing.
- Important reveal timing.

**Exit condition:** Weak directing decisions can be identified before expensive final rendering.

## 18.12 Phase 12 — Cross-topic regression testing

Use at least the following subject categories:

**Hypothetical science:** Ocean teleportation.

**Mechanical explanation:** A machine or device mechanism.

**Historical narrative:** An event with characters, cause and effect, and a clear consequence.

**Comedy or unusual fact:** A subject requiring setup and payoff.

**Scale comparison:** A topic requiring major camera travel or size reveals.

The system must use the same existing visual identity across all tests.

**Exit condition:** Directing and audio decisions adapt appropriately without producing separate visual styles.

## 18.13 Phase 13 — Double verification

For every modified component:

**First post-change check:** Verify file changes, instruction compatibility, and protected-system preservation.

**Second post-change check:** Verify behavior using real outputs, including visual and audio tests.

If either check fails, correct or revert the component.

**Exit condition:** No unresolved regression or unauthorized modification remains.

## 18.14 Phase 14 — Final reconciliation

Review the original reference manifest again.

Confirm that every useful original capability was evaluated.

Confirm that missing in-scope capabilities were restored or documented with an explicit reason why they could not be.

Confirm that out-of-scope differences are clearly reported.

**Exit condition:** Feature-parity assessment and modification report are complete.

---

# Part XVII — Acceptance Tests

## 19. Video-direction tests

| Test | Failure condition |
|---|---|
| Opening | Premise remains visually unclear or uninteresting for an unjustified interval |
| Visual progression | Long interval with no meaningful change |
| Camera visibility | Important movement is perceptually insignificant |
| Rapid movement | Destination becomes confusing or unreadable |
| Controlled cut | Unmotivated jump or continuity error |
| Narration alignment | Visual demonstration does not support the spoken content |
| Captions | Important text is unreadable or obstructed |
| Duration | Outside 50–70 seconds |
| Narration | Unnecessary dramatic gaps or unapproved pacing changes |

## 19.1 Sound tests

| Test | Failure condition |
|---|---|
| Simple generated ding | Unnecessarily outsourced or poor synthesis quality |
| Water splash | Unrealistic result where a suitable recording is available |
| Bubble ambience | Distracts from the focal event |
| Boat creaking | Included without narrative justification |
| Focal impact | Not clearly recognizable in the final mix |
| Music ducking | Narration becomes difficult to understand |
| Sound repetition | Identical effects create obvious artificial repetition |
| Licensing | Source rights cannot be verified |
| Cache | Duplicate or unapproved assets enter permanent storage |
| Timing | Effect does not match the visual event |

## 19.2 Music tests

The score must demonstrate:

- A coherent musical identity.
- Suitable overall mood.
- Controlled musical development.
- Appropriate changes in intensity.
- Clear narration.
- No unnecessary abrupt musical transitions.
- Acceptable instrument quality.
- A deliberate ending.
- Verified usage rights.

## 19.3 Protected-system regression tests

Verify that:

- Character appearance remains unchanged.
- Environment appearance remains unchanged.
- Lighting and rendering style remain unchanged.
- Existing resolution and output requirements remain unchanged.
- Existing asset libraries remain intact.
- Existing narration rules remain active.
- Captions and labels remain permitted.
- No unrelated source files changed.
- No duplicate controllers or conflicting instruction files were introduced.

---

# Part XVIII — Retention Measurement After Publishing

## 20. Why prepublication QA is insufficient

A system can detect technical weaknesses and estimate the quality of directing decisions.

It cannot guarantee that viewers will stay.

The production system should therefore learn from actual YouTube performance once enough data exists.

Relevant metrics include:

- Stayed-to-watch rate.
- Engaged views.
- Average view duration.
- Average percentage viewed.
- Retention across the timeline.
- Rewatch behavior where measurable.
- Sections with unusually large audience loss.

Official references:

- [YouTube audience retention](https://support.google.com/youtube/answer/9314415)
- [YouTube content performance and Shorts metrics](https://support.google.com/youtube/answer/12220281)

YouTube has changed some view-counting rules over time, including an update effective August 24, 2026. Metrics must therefore be interpreted using the definitions applicable to the reporting period.

## 20.1 What the AI should learn

The system should associate performance with its directing decisions.

For example, a weak opening might indicate inadequate premise clarity, an excessive setup, or poor initial visual emphasis.

It should not automatically conclude that the opening failed because its first camera movement was slow.

The system should compare multiple examples and test controlled variations.

A single video is not enough to establish a universal pacing rule.

## 20.2 Preventing false conclusions

The feedback system must distinguish correlation from causation.

A short with high retention may perform well because of its topic, narration, audience, or other factors.

A dramatic camera move may help, but its effect cannot be isolated without appropriate comparisons.

Store production metadata so comparisons can account for topic category, duration, narration rate, opening structure, visual-event density, camera intensity, sound density, and musical design.

---

# Part XIX — Required Final Audit and Change Report

## 21. Reporting standard

At the completion of implementation, ChatGPT must provide a detailed evidence-based report.

The report must include the following.

### 21.1 Source inventory

Identify all original reference files and current knowledge-base files that were inspected.

Provide the source revision and relevant content hashes.

### 21.2 Capability classification

For every original capability, report whether it is present, equivalent, absent, superseded, protected, or restored.

### 21.3 Modifications

For every changed component, report:

- Exact file path.
- Original behavior.
- New behavior.
- Why the change was necessary.
- Associated dependencies.
- Verification evidence.
- Regression results.

### 21.4 Unchanged systems

List the protected systems and confirm their unchanged status through diff or equivalent evidence.

### 21.5 Failed or unresolved items

Document:

- Unavailable files.
- Unverifiable behavior.
- Incompatible dependencies.
- Licensing limitations.
- Remaining production defects.
- Any protected feature requiring separate authorization.

Do not describe an unresolved item as completed.

### 21.6 Test outputs

Include the relevant animatics, videos, audio stems, cue sheets, quality reports, and before-and-after comparisons where available.

### 21.7 Final completion status

A component is complete only when:

1. Its implementation is present.
2. Its instructions are aligned.
3. Its dependencies are functional.
4. Its tests pass.
5. Its output demonstrates the intended behavior.
6. Its changes remain within scope.
7. No duplicate or conflicting system was introduced.

---

# Part XX — Implementation Risks and Alternative Approaches

## 22. Risk: Existing systems are more advanced than expected

The customized knowledge base may already include sophisticated camera planning, sound priority, audio caching, or music generation.

**Action:** Preserve those systems and correct only verified weaknesses.

Do not introduce duplicate frameworks.

## 22.1 Risk: Missing reference features require protected changes

A missing original feature may depend on the renderer, character system, or visual-style configuration.

**Action:** Document the dependency and evaluate compatible alternatives. Do not modify the protected component without authorization.

## 22.2 Risk: Original reference code is too specific to the bridge example

Some functions contain fixed shot times, physical events, or musical decisions for the original short.

**Action:** Extract reusable algorithms and interfaces where appropriate. Do not import the bridge-specific narrative as a universal template.

## 22.3 Risk: Procedural audio quality remains inadequate

The generator may create recognizable but artificial effects.

**Action:** Compare recordings, hybrid approaches, and specialized AI audio generation. Keep procedural generation for sound categories where it performs well.

## 22.4 Risk: Online sourcing is unavailable

A provider may require authentication, reject automated access, restrict commercial use, or lack an appropriate asset.

**Action:** Use approved local alternatives or create the sound with another verified method.

Do not bypass access controls or assume downloading rights.

## 22.5 Risk: Music becomes stylistically inconsistent

Generating unrelated tracks for every video may weaken the channel's sonic identity.

**Action:** Use a stable musical palette and adaptable arrangements.

A single permanent soundtrack is not required.

## 22.6 Risk: Excessive camera motion reduces comprehension

Aggressive movement may create visual energy while hiding useful information.

**Action:** Use smooth speed ramps and controlled movement intensity. Evaluate the destination and focal subject, not just camera velocity.

## 22.7 Risk: Too many sound effects compete for attention

An overly literal audio system may reproduce every visible action.

**Action:** Apply narrative sound priority and omit incidental effects.

## 22.8 Risk: Audio QA focuses only on numbers

A soundtrack may meet loudness targets but still sound weak or artificial.

**Action:** Combine measurements with context-aware listening tests.

## 22.9 Risk: Reference files introduce conflicting instructions

The original repository prohibits captions, while the customized instructions allow them.

**Action:** Preserve the later user requirement. Import useful reference guidance without importing obsolete conflicts.

## 22.10 Risk: Implementation becomes unnecessarily large

Creating multiple agents, controllers, caches, and configuration files may increase complexity.

**Action:** Add only the minimum required capabilities. Reuse existing abstractions and avoid broad architectural changes.

---

# Part XXI — Final Engineering Requirements

## 23. Required result

The finished knowledge base should:

1. Accept general descriptions of video topics.
2. Independently create suitable 50–70-second stories.
3. Preserve continuous, fast-paced narration.
4. Use the existing consistent visual style.
5. Plan meaningful visual progression.
6. Choose slow, moderate, and rapid camera movements according to narrative purpose.
7. Preserve smooth camera behavior and controlled cuts.
8. Use permitted captions, labels, indicators, and diagrams when useful.
9. Select sound effects according to narrative importance.
10. Generate simple synthetic sounds efficiently.
11. Reuse approved realistic recordings for complex sounds.
12. Obtain missing audio from authorized online sources when needed.
13. Use hybrid or AI-generated effects when they provide a verified improvement.
14. Cache valuable reusable audio assets.
15. Preserve licensing and provenance records.
16. Keep narration intelligible.
17. Make important effects clearly audible.
18. Avoid unnecessary audio clutter.
19. Use coherent, appropriately adaptive background music.
20. Verify visual and audio behavior before final rendering.
21. Learn carefully from measured published-video performance.
22. Audit every feature of the original reference repository.
23. Restore applicable missing capabilities without duplication.
24. Preserve all newer user customizations.
25. Avoid unauthorized changes to unrelated systems.
26. Perform double verification before and after every permitted modification.
27. Produce complete evidence of implemented, preserved, missing, and unresolved features.

## 24. Final implementation principle

The knowledge base should not become a collection of increasingly specific rules for every possible YouTube topic.

It should become a reliable set of reusable directing decisions.

The AI must understand the relationship between narrative intent, camera movement, visual information, narration, sound effects, music, and viewer comprehension.

The original GitHub repository provides useful technical methods and reference material. The customized knowledge base may already contain improved versions of several of them.

Therefore, implementation must begin with **complete verification**, followed by the smallest necessary changes.

The target is not maximum camera movement, maximum sound density, or maximum editing frequency.

The target is a coordinated video in which every important visual and audio decision serves the story.

---

# Research Sources and Technical References

## Original implementation

1. [Claude Animated Shorts repository](https://github.com/mromidev/claude-animated-shorts)
2. [README and architecture](https://github.com/mromidev/claude-animated-shorts/blob/main/README.md)
3. [Main skill instructions](https://github.com/mromidev/claude-animated-shorts/blob/main/SKILL.md)
4. [Camera and motion report](https://github.com/mromidev/claude-animated-shorts/blob/main/references/reports/motion.md)
5. [Style bible](https://github.com/mromidev/claude-animated-shorts/blob/main/references/STYLE_BIBLE.md)
6. [Camera and story source](https://github.com/mromidev/claude-animated-shorts/blob/main/templates/bridge/story.ts)
7. [Procedural sound generator](https://github.com/mromidev/claude-animated-shorts/blob/main/templates/audio/sfx_gen.py)
8. [Sound cue system](https://github.com/mromidev/claude-animated-shorts/blob/main/templates/audio/sfx.py)
9. [Music composition](https://github.com/mromidev/claude-animated-shorts/blob/main/templates/audio/music.py)
10. [Audio mixing](https://github.com/mromidev/claude-animated-shorts/blob/main/templates/audio/mix.py)
11. [Frame-level quality assurance](https://github.com/mromidev/claude-animated-shorts/blob/main/templates/scripts/short_qa.py)

## Audience attention and video performance

12. [The Dynamic Effects of Visual Complexity and Scene Cuts on Viewer Attention, 2026](https://link.springer.com/article/10.1007/s11747-025-01137-x)
13. [Effects of Continuity or Discontinuity in Actual Film Editing](https://journals.sagepub.com/doi/10.1177/0276237417744590)
14. [YouTube — Audience retention](https://support.google.com/youtube/answer/9314415)
15. [YouTube — Understanding content performance](https://support.google.com/youtube/answer/12220281)

## Sound design and audio engineering

16. [ITU-R BS.1770 loudness standard](https://www.itu.int/rec/R-REC-BS.1770/en)
17. [EBU R128](https://tech.ebu.ch/publications/r128)
18. [EBU R128 short-form supplement](https://tech.ebu.ch/publications/r128s1)
19. [Audio Engineering Society — Dialogue intelligibility](https://aes.org/resources/audio-topics/loudness-project/dialogue-intelligibility/)
20. [Universal Category System](https://universalcategorysystem.com/)

## Music direction

21. [How Soundtracks Shape What We See](https://pmc.ncbi.nlm.nih.gov/articles/PMC7575867/)
22. [On Music's Potential to Convey Meaning in Film](https://journals.sagepub.com/doi/10.1177/0305735619835019)
23. [FMOD Studio documentation](https://www.fmod.com/docs/2.04/studio/)
24. [Berklee — Music Composition and Preparation for Video Games](https://online.berklee.edu/courses/music-composition-and-preparation-for-video-games)

## Sound licensing

25. [YouTube Audio Library](https://support.google.com/youtube/answer/3376882)
26. [Sonniss GDC Bundle License](https://sonniss.com/gdc-bundle-license/)
27. [Freesound Terms](https://freesound.org/docs/api/terms_of_use.html)
28. [Freesound FAQ](https://freesound.org/help/faq/)
29. [Pixabay Terms](https://pixabay.com/service/terms/)
30. [BBC Sound Effects Licensing](https://sound-effects.bbcrewind.co.uk/licensing)
31. [Creative Commons Attribution Guidelines](https://creativecommons.org/reusing-cc-licensed-content/)

**End of research document.**
