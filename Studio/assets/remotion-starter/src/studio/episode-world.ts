import * as THREE from 'three';
import {LIGHTS, LOOK} from '../videos/bridge/lights';
import {TONE, CHAR, untone} from '../videos/bridge/shade';
import {CARD_K, DEFAULT_CARD_GAIN} from '../videos/bridge/cardshade';
import {BRIGHT_NEUTRAL} from './bright-look';
import {NOINK} from '../videos/bridge/ink';
type ShadowSampling = {mapSize?:number; filterRadius?:number};
type SunShadow = ShadowSampling & {span?:number};
type SpotShadow = ShadowSampling & {focus?:number};
type LightLevels = {keyIntensity?:number; fillIntensity?:number; characterExposure?:number; bloom?:number};
type FogRange = [near: number, far: number];
export type EpisodeLighting = LightLevels & {
  fogRange?:FogRange;
  environmentInk?:'subtle'|'strong'|'none';
  sunShadow?:SunShadow;
  gradeAmount?:number;
  characterPracticalResponse?:number;
  preset?:'day'|'golden'; sunPosition?:[number,number,number]; target?:[number,number,number];
  sky?:string; fog?:string; keyColor?:string; fillColor?:string; groundColor?:string; characterTint?:string;
  practicals?:Record<string,{intensity:number;color?:string;shadow?:SpotShadow}>;
  changes?:Array<LightLevels & {start:string;end:string;fogRange?:FogRange}>;
};
import type {CameraPose} from './action-camera';

/** Sample the locked frame independently, including when the renderer seeks backwards. */
export function lightingAt(frame:number, events:Record<string,number>, source:EpisodeLighting = {}):EpisodeLighting {
  if (!source.changes?.length) return source;
  const base=LIGHTS[source.preset ?? 'day'];
  const levels={keyIntensity:source.keyIntensity ?? base.sunI,fillIntensity:source.fillIntensity ?? base.hemiI,
    characterExposure:source.characterExposure ?? 1, bloom:source.bloom ?? BRIGHT_NEUTRAL.bloom};
  let fogRange=source.fogRange;
  for (const change of source.changes) {
    if (frame<events[change.start]) break;
    const fraction=THREE.MathUtils.smoothstep(frame,events[change.start],events[change.end]);
    for (const key of ['keyIntensity','fillIntensity','characterExposure','bloom'] as const) {
      const end=change[key];
      if (end !== undefined) levels[key]=THREE.MathUtils.lerp(levels[key],end,fraction);
    }
    if (change.fogRange) {
      const [near,far]=fogRange ?? [base.fogNear,base.fogFar];
      fogRange=[THREE.MathUtils.lerp(near,change.fogRange[0],fraction),
                THREE.MathUtils.lerp(far,change.fogRange[1],fraction)];
    }
  }
  return {...source,...levels,...(fogRange ? {fogRange} : {})};
}

/** Episode scenery uses the retained lighting uniforms and composer, without bridge-specific staging. */
export class EpisodeWorld {
  root = new THREE.Group();
  private sun = new THREE.DirectionalLight(LIGHTS.day.sunCol, LIGHTS.day.sunI);
  private hemi = new THREE.HemisphereLight(LIGHTS.day.sky, LIGHTS.day.ground, LIGHTS.day.hemiI);
  private sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 128),
    new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,depthWrite:false,fog:false}));
  private skyPreset?: string;
  private requestedSpotMapSize = new WeakMap<THREE.SpotLight,number>();
  constructor(shadow:SunShadow = {}) {
    this.sky.layers.set(NOINK);
    this.sky.renderOrder = -1;
    this.root.add(this.sky);
    this.sun.castShadow = true;
    this.sun.shadow.camera.layers.enable(NOINK);
    const halfSpan=(shadow.span ?? 28)/2;
    this.sun.shadow.mapSize.setScalar(shadow.mapSize ?? 2048);
    this.sun.shadow.radius=shadow.filterRadius ?? 1;
    this.sun.shadow.camera.left = this.sun.shadow.camera.bottom = -halfSpan;
    this.sun.shadow.camera.right = this.sun.shadow.camera.top = halfSpan;
    this.sun.shadow.camera.near = .1; this.sun.shadow.camera.far = 80;
    this.sun.shadow.bias = LIGHTS.day.bias;
    this.sun.shadow.normalBias = LIGHTS.day.normalBias;
    this.root.add(this.sun, this.sun.target, this.hemi);
  }
  update(_id: number, _frame: number, camera: THREE.PerspectiveCamera, scene: THREE.Scene, pose: CameraPose, lighting:EpisodeLighting = {}) {
    camera.position.set(...pose.pos); camera.up.set(0, 1, 0); camera.lookAt(...pose.look); camera.rotateZ(pose.roll);
    camera.fov = pose.fov; camera.near = .04; camera.far = 600;
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); camera.layers.enable(NOINK);
    const preset=lighting.preset ?? 'day', light=LIGHTS[preset];
    const az=light.az*Math.PI/180, el=light.el*Math.PI/180;
    const offset=new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(20);
    this.sun.target.position.set(...(lighting.target ?? [0,0,0] as const));
    this.sun.position.copy(this.sun.target.position).add(offset);
    if (lighting.sunPosition) this.sun.position.set(...lighting.sunPosition);
    this.sun.color.set(lighting.keyColor ?? light.sunCol); this.sun.intensity=lighting.keyIntensity ?? light.sunI;
    this.hemi.color.set(lighting.fillColor ?? light.sky);this.hemi.groundColor.set(lighting.groundColor ?? light.ground);this.hemi.intensity=lighting.fillIntensity ?? light.hemiI;
    this.sky.visible = lighting.sky === undefined;
    this.sky.position.copy(camera.position);
    if (this.sky.visible && this.skyPreset !== preset) {
      const stops = LOOK[preset].sky;
      const colors = stops.c.map(color => untone(color));
      const vertices = this.sky.geometry.getAttribute('position');
      const rgb = new Float32Array(vertices.count*3);
      const tint = new THREE.Color();
      for (let i=0; i<vertices.count; i++) {
        const elevation = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(vertices.getY(i)/400,-1,1)));
        let high=1;
        while (high<colors.length-1 && elevation>stops.e[high]) high++;
        const t=THREE.MathUtils.smoothstep(elevation,stops.e[high-1],stops.e[high]);
        tint.copy(colors[high-1]).lerp(colors[high],t).toArray(rgb,i*3);
      }
      this.sky.geometry.setAttribute('color',new THREE.BufferAttribute(rgb,3));
      this.skyPreset=preset;
    }
    scene.background = this.sky.visible ? null : new THREE.Color(lighting.sky);
    for (const [name,settings] of Object.entries(lighting.practicals ?? {})) {
      const fixture=this.root.getObjectByName(name);
      if (!(fixture instanceof THREE.Light)) throw new Error("Name the episode light in the set: "+name);
      fixture.intensity=settings.intensity;
      if (settings.color) fixture.color.set(settings.color);
      if (settings.shadow) {
        if (!(fixture instanceof THREE.SpotLight)) throw new Error("Shadow settings need a spotlight: "+name);
        const {mapSize,filterRadius,focus}=settings.shadow;
        const shadow=fixture.shadow;
        if (mapSize!==undefined && this.requestedSpotMapSize.get(fixture)!==mapSize) {
          if (shadow.mapSize.x!==mapSize || shadow.mapSize.y!==mapSize) {
            shadow.dispose();
            shadow.map=null;
            shadow.mapPass=null;
            shadow.mapSize.setScalar(mapSize);
          }
          // Three.js may clamp the allocated map to the renderer's maximum texture size.
          this.requestedSpotMapSize.set(fixture,mapSize);
        }
        if (filterRadius!==undefined) shadow.radius=filterRadius;
        if (focus!==undefined) shadow.focus=focus;
      }
    }
    this.sun.shadow.bias=light.bias;
    this.sun.shadow.normalBias=light.normalBias;
    const [fogNear,fogFar]=lighting.fogRange ?? [light.fogNear,light.fogFar];
    scene.fog = new THREE.Fog(lighting.fog ?? light.fog, fogNear, fogFar);
    TONE.uLitCol.value.set(...light.lit); TONE.uLambert.value = light.lambert;
    TONE.uSideK.value = light.sideK; TONE.uTerm.value = light.term;
    TONE.uShadeCol.value.set(...light.shade);TONE.uShadeLift.value.set(...light.lift);
    TONE.uBounce.value.set(...LOOK[preset].bounce); TONE.uSat.value = LOOK[preset].sat;
    CHAR.uCharTint.value.set(...light.charTint);CHAR.uCharShade.value=light.charShade;
    CHAR.uGrad.value=light.charGrad;CHAR.uBodyGrad.value=light.bodyGrad;CHAR.uSideTint.value.set(...light.sideTint);
    CARD_K.uPracticalResponse.value=lighting.characterPracticalResponse ?? 0;
    CARD_K.uGain.value=DEFAULT_CARD_GAIN*(lighting.characterExposure ?? 1);
    if (lighting.characterTint) {
      const tint=new THREE.Color(lighting.characterTint);
      CHAR.uCharTint.value.set(tint.r,tint.g,tint.b);
    }
    return new THREE.Vector3(...pose.look);
  }
}
