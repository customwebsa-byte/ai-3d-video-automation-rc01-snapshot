# Character contact in the production world

This is a runnable code fixture. Earlier exports can predate the latest torso/cap fixes; treat them as historical unless their source hashes match the current implementation. Use the [current decisions](../../references/production-decisions.md) and the latest [verification record](../../references/validation.md) when choosing a visual reference.

This isolated proof places the approved front-facing fisherman in the retained bridge World. It uses the production ThreeCanvas, character shading, ink, depth of field, tone mapping and grade, with the user's selected bright neutral daylight and restrained bloom. Its camera uses the selected brisk travel speed. The composition is adapted from Bridge.tsx, retaining the studio's MIT notice. The original front drawing has an optional hand/pose extension; the normal drawing path remains unchanged when it is absent.

The default eight-second proof reaches a lever, moves it, shows its indicator, returns it and withdraws the hand. Props remain in the same world throughout. Pass input props interaction=pickup for lifting and putting down a ball. Canvas targets map into world coordinates using SU and the actor's fixed yaw. Contact occurs at frame 36; the first manipulation completes at 65, return completes at 185 and withdrawal ends at 215. The lever follows a fixed-radius arc. The original front standing feet remain planted.

The earlier scripts/character-action-proof.tsx is an isolated canvas test of pose controls. Use this world proof to check production integration. A new episode should adapt the action target to its own world geometry and planned camera. Verify occlusion, card orientation and reach in that view. Add a release event when an object should leave the hand.

Render from the studio root

```powershell
& assets/remotion-starter/node_modules/.bin/remotion.cmd render projects/action-world-proof/index.tsx WorldActionProof projects/action-world-proof/out/proof.mp4 --scale=0.5 --gl=angle --concurrency=2
```

The default path has linked pushes, banked turns and height changes, with about 22 frames of principal travel per reframe. This path belongs to the fixture; an episode needs action-led camera keys. Input props proofCamera=static or orbit retain the earlier diagnostic views. scripts/action-camera.ts supplies the path before World.update calculates visibility and shadows. Keep the complete hand, grip and indicator inside the frame at the consequence. The character remains a shaded 2D card inside the 3D world, matching the studio's selected 2.5D construction. This integration proof does not establish full-story pacing or audio acceptance.
