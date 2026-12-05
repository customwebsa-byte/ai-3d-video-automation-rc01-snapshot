import * as THREE from 'three';
import {LIGHTS, LOOK} from '../videos/bridge/lights';
import {TONE, CHAR, untone} from '../videos/bridge/shade';
import {NOINK} from '../videos/bridge/ink';
export type EpisodeLighting = {
  preset?:'day'|'golden'; sunPosition?:[number,number,number]; target?:[number,number,number];
  keyIntensity?:number; fillIntensity?:number; sky?:string; fog?:string; bloom?:number;
};
import type {CameraPose} from './action-camera';

/** Episode scenery uses the retained lighting uniforms and composer, without bridge-specific staging. */
export class EpisodeWorld {
  root = new THREE.Group();
  private sun = new THREE.DirectionalLight(LIGHTS.day.sunCol, LIGHTS.day.sunI);
  private hemi = new THREE.HemisphereLight(LIGHTS.day.sky, LIGHTS.day.ground, LIGHTS.day.hemiI);
  private sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 128),
    new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,depthWrite:false,fog:false}));
  private skyPreset?: string;
  constructor(_kit?: unknown) {
    this.sky.layers.set(NOINK);
    this.sky.renderOrder = -1;
    this.root.add(this.sky);
    this.sun.castShadow = true;
    this.sun.shadow.camera.layers.enable(NOINK);
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = this.sun.shadow.camera.bottom = -14;
    this.sun.shadow.camera.right = this.sun.shadow.camera.top = 14;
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
    this.sun.color.set(light.sunCol); this.sun.intensity=lighting.keyIntensity ?? light.sunI;
    this.hemi.color.set(light.sky);this.hemi.groundColor.set(light.ground);this.hemi.intensity=lighting.fillIntensity ?? light.hemiI;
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
    this.sun.shadow.bias=light.bias;
    this.sun.shadow.normalBias=light.normalBias;
    scene.fog = new THREE.Fog(lighting.fog ?? light.fog, light.fogNear, light.fogFar);
    TONE.uLitCol.value.set(...light.lit); TONE.uLambert.value = light.lambert;
    TONE.uSideK.value = light.sideK; TONE.uTerm.value = light.term;
    TONE.uShadeCol.value.set(...light.shade);TONE.uShadeLift.value.set(...light.lift);
    TONE.uBounce.value.set(...LOOK[preset].bounce); TONE.uSat.value = LOOK[preset].sat;
    CHAR.uCharTint.value.set(...light.charTint);CHAR.uCharShade.value=light.charShade;
    CHAR.uGrad.value=light.charGrad;CHAR.uBodyGrad.value=light.bodyGrad;CHAR.uSideTint.value.set(...light.sideTint);
    return new THREE.Vector3(...pose.look);
  }
}
