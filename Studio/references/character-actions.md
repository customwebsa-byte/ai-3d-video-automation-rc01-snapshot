# Earlier character capability survey

> Optional source and engineering reference. Use the current [cast and contact guide](production.md#walk-and-interact) to author an ordinary episode. The survey retains earlier action and appearance choices for inspection.

For a character-led beat, choose a visible goal, an action and a consequence before selecting the camera. A person can reach, take, carry, operate, brace, evade, point, compare or react. Choose actions that explain this story. A mechanism-only beat can keep people out of frame. Give a deliberate still reaction a reason and an endpoint.

Add an action row beside each relevant picture row in SCRIPT.md with actor ID, intention, target/object ID, starting pose, anticipation frame, contact frame, consequence frame, end frame and next pose. Specify the visible change caused by the action. Synchronize contact and consequence to the checked voice and sound cues. For example, the person reaches the lever, grips it, moves it, the valve opens and water begins flowing. A camera pan over the standing person leaves those events unimplemented.

The original bridge supports marching, falls, swimming reactions, a parent pushing a swing and an officer hammering a sign. These are implemented in the preserved cast.ts and toon.ts. The active bodyFront/bodySide functions retain these controls. Their existence establishes available actions, while a new episode still needs its own action curves, target positions and consequences.

## Choose actions from the story

Choose an intention, visible action and consequence for a person-led beat. Consult these source action controls when an episode needs a compatible extension. Use stillness when it communicates something deliberate. Reframing a static person is insufficient evidence that a scripted action happened.

| Story action | Retained or adapted controls | Episode work required |
| --- | --- | --- |
| Walk, stroll, march, approach, retreat | Front march/stroll and side march; original cast.ts moves roots and derives gait from speed | Author the route, speed, gait distance, support height, start/stop and viewpoint |
| Reach, take, lift, carry, place, release | Preferred front hand/pose extension; original side push/hand | Define attachment and release, shared hand/object transforms and any carried-object motion |
| Push, pull, operate a lever or switch | Side push and preferred front contact; contactAction pivot arc | Define force direction, contact, manipulation and a visible mechanism result |
| Strike or attack when the story calls for it | Original front hammer swing, front hand target, body tilt and expressions | Author anticipation, swing, exact target contact, recoil and the target's reaction; the original example is sign hammering, not a general combat system |
| Fall, stumble, evade or jump | Original fall pose, expressions, body tilt and actor world transforms | Author the trajectory, support/contact changes, landing and consequence; a jump needs its own trajectory |
| Sit or swing | Front sit; side swing and swingKid | Place the support/seat, synchronize its motion and keep contact consistent |
| Point, wave, show, react | Front wave, look, expression, head/body tilt and existing held props | Stage the gesture toward its subject and coordinate the response with the narration |
| Throw, catch or use a new prop | Hand contact, actor transforms and the retained effect/prop drawing tools | Author release/catch and object trajectory; add a compatible drawing only where existing controls are insufficient |

This is a capability map, not a list of fully prebuilt clips. The original repository is a worked bridge story. Reuse its controls, shaders, effects and timing patterns while authoring new action sequences for the episode. Check [the complete 98-file inventory](reference-capabilities.json) when selecting another reference capability. Follow the current production guide for character appearance, lighting and camera direction.

## Walking through the world

GitHub's templates/bridge/cast.ts lines 351–367 already update each stroller's world position and gait from its speed. story.ts also moves the marching column at 1.6 metres per second with two footfalls per cycle. Those examples are retained. For a new route, derive phase from travelled distance rather than only elapsed time, so changing the speed does not create skating feet. For the original side rig, step length is 370 × SU × stride metres and one complete gait cycle covers twice that distance. Keep the contact plane aligned with travel or compensate the stride for its projection.

Use the Studio’s approved graphic body proportions, outfit construction and continuous thin curved limb strokes. The compact officer remains available for the original cast. The GitHub character report explicitly specifies single strokes, slight bowing, dot hands, short shoes, and front/back arm layering. Its `curve` helper and frame-driven poses are the relevant morphing machinery. It is not a general volumetric humanoid animation package.

For a camera that changes viewpoint during walking, `src/studio/human-walker.ts` uses the retained `limbCurve` for each whole limb. Joint guides in `src/studio/walking-pose.ts` control reach, elbow bend, ground contact and opposite arm/leg timing; those guides are invisible. The rendered arm or leg is one continuous deforming stroke. Do not substitute separate visible upper/lower rods, joint spheres, thick tubes or rigid corners. The head and torso retain the approved graphic construction, with view-dependent facial features and an attached cap. World depth handles limb occlusion.

`fixtures/character-locomotion-proof` is the current curved-stroke candidate. Check its REVIEW.json and the exact rendered revision before using it as a production example. Earlier compact-walking and articulated-walking clips were rejected and are superseded. The fisherman cap is the tested outfit; a different hat, carried object or costume requires its own view checks. `attachToHand` supplies a shared grip transform for authored 3D props. It does not invent the missing prop geometry. Preserve the original rifle, sword and other action controls through their existing paths until the adapted attachment has been staged and verified.

The retained `drawFishermanSide` remains a planar drawing helper for explicit side staging. Its compact elbow formula now keeps a continuous bend direction; the former sign flip could jump the hand about 60 design units. A fixed side card is insufficient evidence of correct changing perspective. The corrected cap crown and brim share head coordinates and an intersected seam.

Before accepting a walking proof, check a complete gait cycle from the intended camera range: continuous stroke shapes, constant guide lengths, reachable poses, consistent elbow bend, bounded arm swing, stable planted feet, shoe clearance, head/hat attachment and correct front/side/rear visibility. Inspect consecutive rendered frames and the encoded moving proof. Record every mismatch against the supplied video, not only mathematical measurements. Source checks and visual/style checks are separate requirements.

For plan-driven travel, use the action motion fields described in [the shared 3D plan](story-direction.md#shared-3d-camera-and-actor-plan). motionStatesAt returns position, facing and distance. Derive the side gait from distance / (740 × SU × stride). Map facing to the drawing's axis: the side rig faces local +X, while a frontal or volume character may use +Z. Keep the contact plane aligned with its travel and verify the stance foot rather than compensating with camera motion.

For a strike, `hammerShape(hand, strike, scale)` exposes the same head and handle coordinates that the original front drawing uses. This lets an episode place a 3D target at the actual contact point. The default scale is the approved compact rig's head width; the drawing supplies its own scale internally. fixtures/character-strike-proof uses the preferred fisherman to anticipate, strike a wooden target, show the mark/chips and recoil while the brisk camera moves. Use the same intention → anticipation → contact → reaction structure for another story-driven strike or attack, with a suitable target and prop. Preserve the selected character style when adding a compatible pose.

Use the [stock cast and contact fields](production.md#walk-and-interact) for walking cast, grips, pivots and moving supports. For the retained front and side drawing controls, src/studio/character-action.ts provides the frame-driven reach/contact/manipulation/settle helper. The original bodySide push pose supports a hand target; the preferred bodyFront now also accepts optional hand and pose controls. The illustrated fisherman proof uses drawFisherman with those front controls. At full pose the requested hand reaches its target in character canvas coordinates before any upper-body tilt. The object stays at its original position before contact and follows the hand after attachment. For a lever supply pivot plus equal-radius target and destination points so the grip follows an arc with fixed lever length. Drive a lever or switch from the same manipulation value and trigger its result at the effect frame. Keep the actor root planted during contact unless the action deliberately changes support. For a release, author a release contact and the object's subsequent motion explicitly.

The side push is a two-handed reach; the new front contact is a single right arm using the same thin stroke and dot hand. Match the action to its silhouette and reach envelope. Preserve the approved head, proportions, wardrobe, shading and rendering. Include every pose-changing value in sprite cache keys. A cache key consisting only of actor identity can display the first pose for an entire action despite changing inputs.

## Verify action at source cadence

Render the anticipation, reach, contact, manipulation, consequence and settled state. Revisit each frame after out-of-order rendering to verify deterministic poses. Check hand/object contact in the same coordinate system, support-foot stability, object attachment and release, silhouette readability, target reach, occlusion and the visible effect. Replay at normal speed. Reject a reach that jumps into contact, an object that moves before it is touched, a sliding foot, a frozen cached drawing, or an action whose result is hidden by the camera.

The earlier flat-canvas proof uses bodySide and PARENT and remains a historical interface test. It does not represent the selected character or production world. Run it only when checking that original side interface:

```powershell
& assets/remotion-starter/node_modules/.bin/remotion.cmd render scripts/character-action-proof.tsx CharacterActionProof projects/action-proof.mp4 --gl=angle --concurrency=2
```

Use this proof to check the animation interface. An episode must additionally show its own character action in the existing world and lighting at final framing. Consult the protected visual sources when adapting coordinates. Preserve their appearance while supplying meaningful action.

The [production-world proof](../fixtures/action-world-proof/README.md) is the current integration test: the preferred front fisherman in the retained Three.js world, selected bright neutral light and brisk camera travel. Its default lever moves out and returns; interaction=pickup tests lifting an object and putting it down. Props remain in the scene across both phases. Its interaction.ts converts canvas targets to world coordinates using SU and actor yaw. Use that mapping for 3D props and synchronize pose and prop transform from the same frame. A flat-canvas proof establishes pose behavior. World-space contact, occlusion, depth and lighting require the world proof as well. Verify the effect stays visible through the camera move.

When integrating Actor directly, its constructor starts hidden. Enable it after supplying the frame's drawing request, flush the Pool and bind the texture. Anchor actor and prop roots to the actual support surface. The bridge example includes a bouncing deck in shot 11, so a fixed-height actor there can sink or float despite correct hand timing. Use the translating support controls in the production guide when feet and props move with a platform.

## Check a moving viewpoint

The retained World stages characters in world coordinates, selects front/side drawings and ordinarily yaws their cards toward the camera. story.ts supplies moving look targets, dollies, roll and a curved crane. Character locomotion is a separate world transform paired with a gait phase. Review these separately so a camera move does not conceal a missing action or an incorrect walk.

For prop contact, preserve a compatible contact plane or solve the hand target again when the card changes orientation. Freely billboarding a card while leaving its hand target in another coordinate system can slide the grip across the object. The moving-world proof holds the actor's contact plane fixed while the camera changes angle and height. A substantially different view requires fresh front/side staging and a contact check.

Pass an episode camera override into World.update before visibility, shadow fitting and character-view selection. The optional fifth parameter accepts the existing Cam shape. Omitting it retains the starter's own camera path. Changing the camera afterward can invalidate those dependent calculations. Verify the actor, nearby prop and distant environment through the whole move, then inspect contact and foot placement around cuts and changes of view.
