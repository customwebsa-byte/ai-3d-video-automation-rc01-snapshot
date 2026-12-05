import * as THREE from '../assets/remotion-starter/node_modules/three';
import {LIGHTS, LOOK} from '../assets/remotion-starter/src/videos/bridge/lights';
import {TONE, CHAR} from '../assets/remotion-starter/src/videos/bridge/shade';
import {NOINK} from '../assets/remotion-starter/src/videos/bridge/ink';
import {applyBrightNeutral} from './bright-look';
import type {CameraPose} from './action-camera';

/** Episode scenery uses the retained lighting uniforms and composer, without bridge-specific staging. */
export class EpisodeWorld {
  root = new THREE.Group();
  private sun = new THREE.DirectionalLight(LIGHTS.day.sunCol, LIGHTS.day.sunI);
  private hemi = new THREE.HemisphereLight(LIGHTS.day.sky, LIGHTS.day.ground, LIGHTS.day.hemiI);
  constructor(_kit?: unknown) {
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = this.sun.shadow.camera.bottom = -14;
    this.sun.shadow.camera.right = this.sun.shadow.camera.top = 14;
    this.sun.shadow.camera.near = .1; this.sun.shadow.camera.far = 80;
    this.sun.shadow.bias = LIGHTS.day.bias;
    this.sun.shadow.normalBias = LIGHTS.day.normalBias;
    this.root.add(this.sun, this.sun.target, this.hemi);
  }
  update(_id: number, _frame: number, camera: THREE.PerspectiveCamera, scene: THREE.Scene, pose: CameraPose) {
    camera.position.set(...pose.pos); camera.up.set(0, 1, 0); camera.lookAt(...pose.look); camera.rotateZ(pose.roll);
    camera.fov = pose.fov; camera.near = .04; camera.far = 600;
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); camera.layers.enable(NOINK);
    this.sun.position.set(-8, 14, 7); this.sun.target.position.set(0, 0, 0);
    scene.background = new THREE.Color('#c7dcdf');
    scene.fog = new THREE.Fog('#c7dcdf', 10, 38);
    const light = LIGHTS.day;
    TONE.uLitCol.value.set(...light.lit); TONE.uLambert.value = light.lambert;
    TONE.uSideK.value = light.sideK; TONE.uTerm.value = light.term;
    TONE.uBounce.value.set(...LOOK.day.bounce); TONE.uSat.value = LOOK.day.sat;
    applyBrightNeutral(TONE, CHAR);
    return new THREE.Vector3(...pose.look);
  }
}
