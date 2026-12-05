// "The Bridge That Fell for a Song": our original 67 s short in the flat-characters-in-a-3D-toon-world style.
// One three.js world (world.ts) posed per frame from the story timeline (story.ts). Post chain (look-match pass):
//   InkPass (world ink lines, own pass) -> lens blur pre + main (thin-lens DOF per shot from dofAt) ->
//   [bloom (emissive only) + NEUTRAL tone mapping + colour grade] (one merged EffectPass), MSAA 4.
// Ink runs before the DOF so lines blur with what they belong to; bloom after the DOF so glows defocus with their
// source; the grade is display-referred, so it comes after tone mapping. Every pixel-sized parameter is specified at
// 1080x1920 and scaled with the output size, so stills at --scale 0.5 and the 1440x2560 final match.
// Place changes crossfade by stacking a second canvas for the fade frames; the hook ends on a 4-frame white flash.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Composition, registerRoot, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import {loadKit} from "../../../assets/remotion-starter/src/videos/bridge/world";
import {ScaleWorld as World, scaleCamera, earthMarker} from "./interaction";
import { InkPass, noInkFallback } from "../../../assets/remotion-starter/src/videos/bridge/ink";
import { LensBlur, GrainEffect } from "../../../assets/remotion-starter/src/videos/bridge/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../../../assets/remotion-starter/src/videos/bridge/grade";
import { WorldInteraction } from "./interaction";
import {applyBrightNeutral, BRIGHT_NEUTRAL} from "../../../scripts/bright-look";
import {TONE, CHAR} from "../../../assets/remotion-starter/src/videos/bridge/shade";
import {directedCamera, type CameraKey} from "../../../scripts/action-camera";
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

const Inner: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
  const actionFrame = useCurrentFrame();
  const f = 1900;
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(kit), [kit]);
  const target = useMemo(() => new THREE.Vector3(), []);
  const interaction = useMemo(() => new WorldInteraction(world.root), [world]);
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
  const plannedCamera = scaleCamera(actionFrame);
  target.copy(world.update(id, f, cam, scene, plannedCamera));
  applyBrightNeutral(TONE, CHAR);
  interaction.update(actionFrame, cam);
  noInkFallback(world.root);
  // thin-lens focus: distance along the view axis to the shot's focus point (default: the camera's look target)
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  fpt.copy(target);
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
const ShotView: React.FC<{ id: number; kit: Kit; alpha: number }> = ({ id, kit, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.2, far: 1500 }}>
      <Inner id={id} kit={kit} />
    </ThreeCanvas>
  </AbsoluteFill>
);

const Proof = () => {
  const frame = useCurrentFrame();
  const props = getInputProps() as any;
  const seconds = frame / props.timing.fps;
  const caption = props.captions?.find((item: any) => seconds >= item.s && seconds < item.e);
  const kit = useKit();
  if (!kit) return null;
  const marker=earthMarker(frame),e=props.timing.events;
  const sunLabel=earthMarker(frame,[16,.15,0],13.08);
  const demoLabels=[{...earthMarker(frame,[-.45,.9,0],.12),text:'1× WIDTH'},{...earthMarker(frame,[.35,.9,0],.24),text:'2× WIDTH'}];
  const note=frame>=e.doubling&&frame<e.ratio?'2× WIDTH · 8× VOLUME':frame>=e.ratio&&frame<e.qualification?'ABOUT 1.3 MILLION EARTH VOLUMES':frame>=e.diameter&&frame<e.volume?'ABOUT 109× EARTH’S WIDTH':'';
  return <AbsoluteFill><ShotView id={15} kit={kit} alpha={1}/><div style={{position:'absolute',top:95,left:35,right:35,textAlign:'center',color:'#3a3730',background:'#f6f0dfdd',padding:12,font:'bold 30px Arial'}}>SIZE COMPARISON · SPACING NOT TO SCALE</div>{note&&<div style={{position:'absolute',top:165,left:30,right:30,textAlign:'center',color:'#3a3730',font:'bold 38px Arial'}}>{note}</div>}{marker.visible&&<div style={{position:'absolute',left:marker.x,top:marker.y}}>{marker.radius<14&&<div style={{position:'absolute',left:-10,top:-10,width:20,height:20,border:'2px solid #425e73',borderRadius:'50%'}}/>}<span style={{position:'absolute',left:marker.radius<14?15:-45,top:marker.radius<14?-15:marker.radius+15,color:'#243d53',font:'bold 28px Arial',whiteSpace:'nowrap'}}>Earth</span></div>}{sunLabel.visible&&frame<e.doubling&&<div style={{position:'absolute',left:sunLabel.x-35,top:sunLabel.y-sunLabel.radius-45,color:'#7a592d',font:'bold 30px Arial'}}>Sun</div>}{frame>=e.doubling&&frame<e.ratio&&demoLabels.map(label=><div key={label.text} style={{position:'absolute',left:label.x-70,top:label.y+label.radius+15,color:'#243d53',font:'bold 28px Arial'}}>{label.text}</div>)}{caption && <div style={{position:"absolute",top:props.captionY - 35,left:68,right:68,textAlign:"center",color:"#edf7ff",font:"bold 52px Arial",WebkitTextStroke:"5px #2e1b1d",paintOrder:"stroke fill",textShadow:"0 1px 2px #19280d"}}>{caption.text}</div>}{props.preview && <div style={{position:"absolute",top:20,left:20,color:"white",background:"#17212dcc",padding:12,font:"24px Arial"}}>Timing preview · speech review pending</div>}</AbsoluteFill>;
};
registerRoot(() => <Composition id="ScaleRegression" component={Proof} width={1080} height={1920} fps={30} durationInFrames={(getInputProps() as any).timing.total}/>);
