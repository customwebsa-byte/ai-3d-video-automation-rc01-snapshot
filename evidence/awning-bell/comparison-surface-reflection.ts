import * as THREE from 'three';
import {NOINK} from '../videos/bridge/ink';

/** A local view of the set for polished surfaces. The scene owns lighting and placement. */
export class SurfaceReflection {
  private target:THREE.WebGLCubeRenderTarget;
  private camera:THREE.CubeCamera;
  private capturedState?:number;
  readonly texture:THREE.CubeTexture;

  constructor(resolution=128, far=600) {
    this.target=new THREE.WebGLCubeRenderTarget(resolution,{type:THREE.HalfFloatType});
    this.texture=this.target.texture;
    this.camera=new THREE.CubeCamera(.015,far,this.target);
    this.camera.layers.enable(NOINK);
  }

  /** Use the same state value while the surroundings and lights are unchanged. */
  capture(gl:THREE.WebGLRenderer, scene:THREE.Scene, center:THREE.Vector3,
          reflectors:THREE.Object3D[], state:number) {
    if(this.capturedState===state && this.camera.position.equals(center)) return;
    this.camera.position.copy(center);
    const visibility=reflectors.map(object=>object.visible);
    const previousTarget=gl.getRenderTarget(), face=gl.getActiveCubeFace(), mip=gl.getActiveMipmapLevel();
    try {
      reflectors.forEach(object=>{object.visible=false;});
      this.camera.update(gl,scene);
      this.capturedState=state;
    } finally {
      reflectors.forEach((object,i)=>{object.visible=visibility[i];});
      gl.setRenderTarget(previousTarget,face,mip);
    }
  }

  dispose(){this.target.dispose();this.capturedState=undefined;}
}
