# Production and Windows setup

[Starter package](../assets/remotion-starter/package.json) · [Bridge source](../assets/remotion-starter/src/videos/bridge/Bridge.tsx) · [Upstream example script](upstream/templates/SCRIPT_example.md)

## Directed episode entry point

From the KB root:

~~~powershell
Dependencies/VideoAnalysis/python.exe scripts/create-episode.py projects/my-episode --id MyEpisode
Set-Location projects/my-episode
npm.cmd ci
npm.cmd run typecheck
npx.cmd remotion compositions src/index.ts
~~~

The copy registers MyEpisode alongside the preserved BridgeShort. The default src/episode.json is a labelled layout example with no narration; replace the topic set, source direction.json and SCRIPT.md. After assembling and checking voice, run lock-direction.py from the KB root against this episode. Render MyEpisode with `--props=src/direction.json`. Both registration duration and the component read the supplied locked packet. Each copy resolves its own locked packages and shader uniforms.

~~~powershell
npm.cmd run still -- MyEpisode out/opening.jpg --props=src/direction.json --frame=0 --scale=0.5 --gl=angle
npm.cmd run render -- MyEpisode out/picture.mp4 --props=src/direction.json --muted --gl=angle
~~~

Use the KB perspective animatic with the same packet; cameraFromPlan is shared with production through the starter studio modules. The bridge setup below remains a reproducible authored example.

## Start a project

Copy `assets/remotion-starter` to an episode folder, excluding `node_modules`, `out` and `render-temp` if present. Use Node.js with npm for the picture. For the upstream audio and QA tools use Python 3 with NumPy, SciPy and Pillow and FFmpeg/ffprobe on PATH. A Chromium renderer with working WebGL is required. Keep the episode's source, voice, approved assets and exports together.

The starter registers `BridgeShort` at 1080×1920, 30 fps, 2,025 frames. It has procedural geometry, actors, terrain, foliage and paint. Upstream omits narration, a final mix and the optional Kenney GLBs. The starter renders picture with procedural foliage and skips absent kit files. For kit dressing, place the needed GLBs under `public/bridge/kenney/` with the names listed in `world.ts`, or build the props from original geometry. Record third-party asset sources in the episode. The untouched upstream source stays in [the pinned snapshot](upstream/README.md).

From the episode folder in PowerShell:

~~~powershell
npm.cmd ci
npm.cmd run typecheck
$env:TEMP = Join-Path (Get-Location) 'render-temp'
$env:TMP = $env:TEMP
New-Item -ItemType Directory -Force $env:TEMP,out | Out-Null
npm.cmd run still -- BridgeShort out/bridge.jpg --frame=40 --scale=0.5 --gl=angle
npm.cmd run render -- BridgeShort out/proof.mp4 --frames=22-51 --scale=0.5 --muted --gl=angle --concurrency=1
~~~

With dependencies already in the starter, PowerShell can call .\node_modules\.bin\remotion.cmd directly. Run it from the starter directory with the same arguments shown above, beginning with still src/index.ts or render src/index.ts.

Remotion can obtain its supported browser on first use. Pass `--browser-executable=<path>` for a compatible installed browser if needed. With a software renderer, test `--gl=swiftshader`; inspect the output for material and pass differences. Give render temp and the episode ample space. Remotion bundles the public assets. Keep public limited to files the composition needs and clear render scratch through the normal project cleanup after jobs exit. [Remotion render options](https://www.remotion.dev/docs/cli/render)

## Direct the episode before the final read

Use [story direction](story-direction.md) for a broad topic brief. Put the visible answer, two opening treatments and the line-to-picture table in the episode's SCRIPT.md beside its fact notes. Prove the opening with scratch narration. Let the picture deliver the premise promptly, then develop an action and consequence within each spoken paragraph.

Use the locked direction packet for new directed episodes. Keep story.ts for the authored bridge and its existing callers. The previous shared-cartoon timing and Portrait sources are absent. Preserve older episode assets and receipts, and verify an episode's imports before attempting its historical rebuild command. Record picture and sound events on the same timeline and use [audio direction](audio-direction.md) for episode-specific sound decisions.

For episode-specific authored direction, use [the shared direction packet](story-direction.md#timing-route-in-the-current-installation). Run lock-direction.py after aligning the final take, then render with src/direction.json as input props and run directed-audio.py on the episode. Drive the episode world and character actions from timing.events in that packet. The direction-regression/mechanism project exercises this route. Its acceptance status depends on the actual narration, rendered output and review records.

Use the [selected camera and lighting baseline](story-direction.md#selected-camera-reference): brisk linked movement, bright neutral daylight and the approved fisherman style. Import the reusable directedCamera helper for story-authored camera keys and applyBrightNeutral after World.update for the selected look. Keep the original composer order and use the neutral daylight grade plus restrained selective bloom. The action-world-proof project demonstrates the preferred front rig performing prop contact while the camera moves. It is an eight-second integration test, not a complete story or proof of cross-topic acceptance.

For a new setting, scripts/episode-world.ts supplies the retained daylight uniforms and shadow rig without the bridge-specific geometry or cast. Pair it with the retained paint, lam materials and composer from the same module set, then build episode-specific scenery. A copied starter has distinct shader uniforms: keep its World, materials, TONE/CHAR and lighting adapter together. For a retained bridge world, the optional sixth World.update argument selects day or golden for that episode; omitting it preserves the original preset. Apply the selected bright neutral uniforms afterward. The historical test adapts its own Bridge component to daylight while preserving the original source example.

Prefer [world camera poses and actor motion in the shared direction file](story-direction.md#shared-3d-camera-and-actor-plan). Run the perspective bounding-box preview before the full scene. Then verify the opening, a substantial turn, an interaction and the landing in the retained shader/post pipeline. Both the scale and frog tests exercise that shared plan route.

## Turn the sample into an episode

When generating narration, follow the [fast narration tutorial](fast-narration-tutorial.md) and the [local narrator guide](voice.md) to plan the delivery by beat, audition and assemble takes, and align the final narration for picture. Start with complete thought-sized takes under the approved profile, review the joins against a connected comparator, and align the assembled file before locking picture.

- **Story source**. Keep fact notes, final narration and line-to-shot mapping in `SCRIPT.md`. Save corrected `voice/words.json` as a UTF-8 array of objects such as `{"s":0.12,"e":0.38,"w":"When"}`. `s` and `e` are start and end in seconds relative to the episode, with monotonic starts and nonnegative durations. If the recorder or aligner emits a different schema, convert it and check the cue words against the actual take.
- **Timeline**. In the locked direction packet, start at frame 0 and make every shot range `[a,b)`. Use story.ts only for the authored bridge route. Set total frames from the voice plus any intended end hold. Record cuts, fades and effect/impact frames. Update `Root.tsx` for the episode's component and composition ID. Maintain one source for frame rate and timeline length. Trim, pad or re-time narration intentionally if the cut changes.
- **Character action**. Follow [character actions](character-actions.md) for actor-led beats. Implement frame-driven poses and prop contact in the episode cast/world. Include changing pose values in drawing cache keys, then render the contact and consequence at source cadence before full production.
- **Visual adaptation**. Keep reusable camera helpers, paint shaders and the composer where suitable. Rebuild the bridge-specific layout, physics, cast roles and shots for the new topic. Stage a visual cause, consequence and explanation. For each shot record the narrative purpose, cue word/frame, subject action, camera and focus targets, and the next attention handoff.
- **Sound adaptation**. The included Python mixer is an example with bridge-specific events and hardcoded section boundaries. Update `timeline.py`, `music.py`, `sfx.py` and `mix.py` together, or build the episode's own cue table and mixer. The supplied mix reads 48 kHz PCM from `voice/voice.wav` and uses `s`/`e` word timing for ducking. Its caches are keyed by stem name. Start with a fresh audio cache after edits to cues, length, music or SFX so a rerun uses the current version. Export an exact-length 48 kHz stereo mix and retain centered narration, stereo ambience and synchronized effects as separate stems when building a directed mix. Duck the supporting sound around the measured voice activity and listen to the intended encoded output.

### Shot lighting and effects in separate episode worlds

The former shared-cartoon Portrait renderer is absent in this installation. New episodes use the retained World and the starter's ThreeCanvas/composer route, as exercised by action-world-proof. Supply the selected bright neutral treatment after the world's per-frame lighting update. The composer runs ink and depth of field before selective bloom, neutral tone mapping and the grade. Above-white source colors drive bloom. Use scene lights and shadow flags on the surfaces that need to receive the light.

The historical Tonga eruption revision illustrates a local burst light on a shadow-casting crater and a bright effect card with timed spray and rings. Its former shared-renderer dependency is missing, so its older rebuild is not current regression evidence. In a new episode, drive effects from the speech-aligned event frame. Render before, onset, peak and decay at the delivery framing, then review the same window at playback speed. Check that the source, nearby surface response and captions remain distinguishable in the encoded result.


## Render and verify

Substitute the new composition ID after adaptation. These commands show the bridge naming and 1440×2560 finish. Add `--browser-executable` if used for the proof.

~~~powershell
npm.cmd run render -- BridgeShort out/picture.mp4 --codec=h264 --crf=16 --scale=1.3333333333333333 --muted --gl=angle
ffmpeg -i out/picture.mp4 -i audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -movflags +faststart out/final.mp4
ffprobe -v error -show_streams -show_format out/final.mp4
ffmpeg -v error -xerror -i out/final.mp4 -an -c:v rawvideo -f null -
python scripts/short_qa.py out/final.mp4 out/qa out/shots.json
~~~

Create `out/shots.json` with `{"shots":[{"id":1,"a":0,"b":120}],"xfade":[],"planned":[]}` using the episode's actual ranges. Add `flash` as a frame pair when used. The optional `planned` array holds inclusive frame pairs for intended discontinuities. For the bridge template specifically, create `out/bridge` and run `python scripts/bridge_shots.py src/videos/bridge/story.ts` to obtain `out/bridge/shots.json`. The template parser expects the bridge's literal TypeScript tables.

The QA helper creates 2-second contact sheets, per-shot statistics, event flags and a loudness report. Run it on clips long enough for a meaningful analysis. Inspect suspicious windows in the export as well as listening and watching it. A successful command establishes technical evidence for the clips run.

On this Windows installation the independent analysis runtime is `Dependencies/VideoAnalysis/python.exe`; it provides the packages in `assets/remotion-starter/scripts/requirements-qa.txt`. Use it for `short_qa.py`, keeping the narrator environment separate. The checker locates FFmpeg/ffprobe on PATH or in the starter's bundled Windows compositor. With the bundled build it measures encoded input loudness through `loudnorm` because `ebur128` is absent, and reads RGB frames through the supported `image2pipe` muxer. It retains the original frame, freeze, pop, silence and contact-sheet checks. A flagged still inspection or motivated cut requires review against the episode's actual manifest; do not suppress flags merely to obtain a clean report.

When using the episode-directed audio adapter, its `--picture` and `--export` options provide a verified mux route. Supply the locked picture and a separate MP4 destination. The adapter checks decoded encoded-audio peaks, retries with measured headroom when needed, validates picture preservation and writes an export QA sidecar. Keep `--preview` for provisional timing packets. A preview with uncorrected ASR words remains a timing preview even when its picture and mix render successfully.

See the [local verification](validation.md) for the tested browser, render range and proof clip.

## Sources and local adaptations

The [upstream snapshot](upstream/README.md) is commit [e3b817b6afc6cd413466d43f11ba31209e034bbf](https://github.com/mromidev/claude-animated-shorts/tree/e3b817b6afc6cd413466d43f11ba31209e034bbf). Its code and docs retain the [MIT license](upstream/LICENSE). Source study images are retained for comparison.

The runnable starter adds the project manifest, dependency lock, TypeScript settings and Remotion entry point. Its composer passes only enabled effects as React elements, preserving pass order. The model loader checks the bundled file list before asking for optional props. The original stills and merge scripts are available in the snapshot. The starter uses the Remotion CLI for rendering. Its QA helper reports muted-video specs, surfaces decode errors and checks frozen spans through the final frame.

## Set planning

Start from actor height (the drawn rig uses 0.00216 metres per design unit), floor level and working prop. Save units, extents, support parents, grip points and camera corridor beside SCRIPT.md. The starter's `src/studio/set-layout.ts` supplies a floor, platform, quiet work zone and window/shelf landmarks. `episode-set.ts` places actor and prop under one support transform, traces a constant-radius lever grip and changes an indicator at the same event. `DirectedEpisode.tsx` applies the camera before posing the scene and uses the retained ink → lens → bloom → neutral tone → daylight grade pipeline from that copy's modules.

For an ocean, keep one surface float and marked descent line through the cutaway to a distinctive shelf at working depth. Stage near details for parallax and distant silhouettes for depth; retain open water where it explains scale. For a pump, build from hand, handle, inlet and outlet positions. Keep a quiet contrasting area behind the valves, and use a window or shelf to locate the wider room. Follow the same air marker out and return to the same landmarks. These are plans to adapt, not automatic set generators.

Sweep camera position and near-plane corners along every output frame, including actor-follow transforms. Use bounds to flag candidates, then ray-test actual focal surfaces against the retained meshes with intentional contact exclusions. `inspectView` provides both routes. Check foot support and moving props at extremes and contact. A ray test only establishes the sampled line; review the visible silhouette and action at mobile size. Move an obstruction or adjust the path before changing global shaders. Recheck newly revealed space on the return pan.

## Queue and retained examples

`projects/` is the disposable episode queue. [Durable fixtures](fixtures.md), review media, active configs and regression imports live outside it. Run `scripts/verify-kb-release.py --scope all` for the current release and add `--historical` for the byte-exact original 495 files. Old dated receipts describe the original layout; the archive and relocation map preserve that identity. Keep original episodes until the owner elects to clear them. `fixtures/node_modules` is the checked junction to the starter installation; each new episode runs its own npm.cmd ci.
