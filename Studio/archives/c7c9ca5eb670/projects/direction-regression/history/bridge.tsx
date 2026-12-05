import {applyBrightNeutral,BRIGHT_NEUTRAL} from "../../../scripts/bright-look";
import {TONE,CHAR} from "../../../assets/remotion-starter/src/videos/bridge/shade";
// "The Bridge That Fell for a Song": our original 67 s short in the flat-characters-in-a-3D-toon-world style.
// One three.js world (world.ts) posed per frame from the story timeline (story.ts). Post chain (look-match pass):
//   InkPass (world ink lines, own pass) -> lens blur pre + main (thin-lens DOF per shot from dofAt) ->
//   [bloom (emissive only) + NEUTRAL tone mapping + colour grade] (one merged EffectPass), MSAA 4.
// Ink runs before the DOF so lines blur with what they belong to; bloom after the DOF so glows defocus with their
// source; the grade is display-referred, so it comes after tone mapping. Every pixel-sized parameter is specified at
// 1080x1920 and scaled with the output size, so stills at --scale 0.5 and the 1440x2560 final match.
// Place changes crossfade by stacking a second canvas for the fade frames; the hook ends on a 4-frame white flash.
import React, { useEffect, useMemo, useState } from "../../../assets/remotion-starter/node_modules/react";
import * as THREE from "../../../assets/remotion-starter/node_modules/three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "../../../assets/remotion-starter/node_modules/remotion";
import { ThreeCanvas } from "../../../assets/remotion-starter/node_modules/@remotion/three";
import { useThree } from "../../../assets/remotion-starter/node_modules/@react-three/fiber";
import { EffectComposer } from "../../../assets/remotion-starter/node_modules/@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "../../../assets/remotion-starter/node_modules/postprocessing";
import { World, loadKit } from "../../../assets/remotion-starter/src/videos/bridge/world";
import { InkPass, noInkFallback, NOINK } from "../../../assets/remotion-starter/src/videos/bridge/ink";
import { LensBlur, GrainEffect } from "../../../assets/remotion-starter/src/videos/bridge/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../../../assets/remotion-starter/src/videos/bridge/grade";
import { Kit } from "../../../assets/remotion-starter/src/videos/bridge/build";
import { TOTAL, FLASH_AT, SHOTS, layersAt, dofAt } from "../../../assets/remotion-starter/src/videos/bridge/story";

export const BRIDGE_FRAMES = TOTAL;

/** A/B switches for test stills only (Remotion inputProps `{ post: { ink: false, ... } }`); everything is on by default. */
type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true, grain: false, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

/** Bloom for emissive sources only (depth.md 6.4). Its MIP chain always starts at 540x960 (half of 1080x1920),
 *  whatever the output size, so the glow keeps the same size relative to the frame (e-fold ~30 px at 1080p,
 *  ~1.5 % of the frame height) at 540, 1080 and 1440 widths. ADD blend: HDR-safe (SCREEN darkens values > 1). */
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: BRIGHT_NEUTRAL.bloom, luminanceThreshold: BRIGHT_NEUTRAL.bloomThreshold, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("bridge kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

type ViewTiming = {focusOverride?:[number,number,number];sourceFrame?:number;highlightBoltHalves?:boolean;cameraOverride?:{pos:[number,number,number];look:[number,number,number];fov:number;roll:number}};
const Inner: React.FC<{ id: number; kit: Kit } & ViewTiming> = ({ id, kit, sourceFrame, cameraOverride, focusOverride, highlightBoltHalves }) => {
  const outputFrame = useCurrentFrame();
  const f = sourceFrame ?? outputFrame;
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(kit), [kit]);
  const highlights = useMemo(() => {
    const halves = world.root.children.filter(o => {
      const g = (o as THREE.Mesh).geometry as THREE.CylinderGeometry | undefined;
      return !!g && g.type === 'CylinderGeometry' && g.parameters.radiusTop === .075 && g.parameters.height === .31;
    });
    if (halves.length !== 2) throw new Error('Expected the two retained bolt halves');
    const rings = halves.map(() => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(.22,.26,40),new THREE.MeshBasicMaterial({color:'#e8c45a',side:THREE.DoubleSide,transparent:true,opacity:.9,depthWrite:false}));
      ring.rotation.x = -Math.PI/2; ring.layers.set(NOINK); ring.visible = false; world.root.add(ring); return ring;
    });
    return {halves,rings};
  },[world]);
  const target = useMemo(() => new THREE.Vector3(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
    grain: new GrainEffect({ amount: 0.025, cellPx: 1.5 }), // film grain, OFF by default (inputProps post.grain): the reference measures no grain and it quadruples the file size
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const post = useMemo(() => {
    const passes = [];
    if (on.ink) passes.push(<primitive key="ink" object={fx.ink} dispose={null} />);
    if (on.lens && on.pre) passes.push(<primitive key="lens-pre" object={fx.lens.pre} dispose={null} />);
    if (on.lens) passes.push(<primitive key="lens-main" object={fx.lens.main} dispose={null} />);
    if (on.bloom) passes.push(<primitive key="bloom" object={fx.bloom} dispose={null} />);
    passes.push(<primitive key="tone" object={fx.tone} dispose={null} />);
    if (on.grade) passes.push(<primitive key="grade" object={fx.grade} dispose={null} />);
    if (on.grain) passes.push(<primitive key="grain" object={fx.grain} dispose={null} />);
    return <EffectComposer multisampling={4}>{passes}</EffectComposer>;
  }, [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(id, f, cam, scene, cameraOverride, BRIGHT_NEUTRAL.grade, cameraOverride ? key => !key.startsWith("bigburst") : undefined));
  highlights.rings.forEach((ring,i) => { ring.visible=!!highlightBoltHalves;ring.position.copy(highlights.halves[i].position);ring.position.y=6.025; });
  applyBrightNeutral(TONE, CHAR);
  noInkFallback(world.root);
  // thin-lens focus: distance along the view axis to the shot's focus point (default: the camera's look target)
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (focusOverride) fpt.set(...focusOverride); else if (d.focus && !cameraOverride) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  gradeFor(fx.grade, BRIGHT_NEUTRAL.grade);
  fx.grain.seed = f; // deterministic per frame
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

/** test stills only: inputProps `{ post: { dpr: 0.5 } }` forces the WebGL buffer size (R3F clamps dpr to >= 1 by default) */
const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; kit: Kit; alpha: number } & ViewTiming> = ({ id, kit, alpha, sourceFrame, cameraOverride, focusOverride, highlightBoltHalves }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.2, far: 1500 }}>
      <Inner id={id} kit={kit} sourceFrame={sourceFrame} cameraOverride={cameraOverride} focusOverride={focusOverride} highlightBoltHalves={highlightBoltHalves} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const BridgeShort: React.FC<ViewTiming & {disableFlash?:boolean}> = ({sourceFrame,cameraOverride,focusOverride,highlightBoltHalves,disableFlash=false}) => {
  const outputFrame = useCurrentFrame();
  const f = sourceFrame ?? outputFrame;
  const kit = useKit();
  if (!kit) return null;
  const flash = !disableFlash && f >= FLASH_AT && f < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][f - FLASH_AT] : 0;
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} sourceFrame={sourceFrame} cameraOverride={cameraOverride} focusOverride={focusOverride} highlightBoltHalves={highlightBoltHalves} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
    </AbsoluteFill>
  );
};
